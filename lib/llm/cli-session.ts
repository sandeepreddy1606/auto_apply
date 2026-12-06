/**
 * A long-lived Claude Code CLI process for one conversation (a live
 * interview), so each turn skips the CLI's ~4 s start-up and sends only the
 * new message instead of the whole transcript.
 *
 *   claude -p --input-format stream-json --output-format stream-json
 *          --include-partial-messages --tools "" --system-prompt …
 *
 * Each turn is one JSON line in; text deltas stream out until a "result"
 * event. A process is reused only if it has seen exactly the history the
 * caller expects; otherwise it's replaced and primed with the full prompt.
 * Idle processes are closed after IDLE_MS. Server only.
 */
import { spawn } from 'node:child_process'
import type { ChildProcessWithoutNullStreams } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { LlmError } from './errors'

const IDLE_MS = 10 * 60_000
const MAX_LIVE = 4

interface Live {
  proc: ChildProcessWithoutNullStreams
  cwd: string
  system: string
  model: string
  thinking: boolean
  /** How many conversation messages this process has seen (caller-defined). */
  seen: number
  lastUsed: number
  busy: boolean
  buf: string
  onLine: ((ev: Record<string, unknown>) => void) | null
  dead: boolean
}

const G = Symbol.for('autoapply.cli-sessions')
type GlobalWith = typeof globalThis & { [G]?: { live: Map<string, Live>; reaper: ReturnType<typeof setInterval> | null } }

function registry() {
  const g = globalThis as GlobalWith
  if (!g[G]) g[G] = { live: new Map(), reaper: null }
  const r = g[G]!
  if (!r.reaper) {
    r.reaper = setInterval(() => {
      for (const [k, l] of r.live) if (!l.busy && Date.now() - l.lastUsed > IDLE_MS) close(k)
    }, 60_000)
    r.reaper.unref?.()
  }
  return r
}

export function close(key: string): void {
  const r = registry()
  const l = r.live.get(key)
  if (!l) return
  r.live.delete(key)
  l.dead = true
  try {
    l.proc.stdin.end()
    l.proc.kill()
  } catch {
    /* already gone */
  }
  fs.rm(l.cwd, { recursive: true, force: true }, () => {})
}

function start(key: string, bin: string, system: string, model: string, thinking: boolean, env: NodeJS.ProcessEnv): Live {
  const r = registry()
  // Keep the number of live processes bounded: close the least recently used.
  while (r.live.size >= MAX_LIVE) {
    const oldest = [...r.live.entries()].filter(([, l]) => !l.busy).sort((a, b) => a[1].lastUsed - b[1].lastUsed)[0]
    if (!oldest) break
    close(oldest[0])
  }
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'aa-live-'))
  const proc = spawn(
    bin,
    ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
      '--tools', '', '--system-prompt', system, '--no-session-persistence', '--model', model, '--effort', 'low',
      // Thinking first holds back the whole reply (measured: 15 s of thinking before the
      // first word of an interviewer turn). Conversation turns don't need it.
      ...(thinking ? [] : ['--settings', JSON.stringify({ alwaysThinkingEnabled: false })])],
    { cwd, env, windowsHide: true },
  )
  const l: Live = { proc, cwd, system, model, thinking, seen: 0, lastUsed: Date.now(), busy: false, buf: '', onLine: null, dead: false }
  proc.stdout.setEncoding('utf8')
  proc.stdout.on('data', (d: string) => {
    l.buf += d
    let i
    while ((i = l.buf.indexOf('\n')) >= 0) {
      const line = l.buf.slice(0, i)
      l.buf = l.buf.slice(i + 1)
      if (!line.trim()) continue
      try {
        l.onLine?.(JSON.parse(line) as Record<string, unknown>)
      } catch {
        /* not JSON: ignore */
      }
    }
  })
  proc.stderr.on('data', () => {})
  proc.on('close', () => {
    l.dead = true
    l.onLine?.({ type: 'result', is_error: true, result: 'The AI process stopped.' })
    if (r.live.get(key) === l) r.live.delete(key)
  })
  proc.on('error', () => {
    l.dead = true
  })
  r.live.set(key, l)
  return l
}

export interface TurnInput {
  key: string
  bin: string
  model: string
  /** Let the model think before answering (slower first word). */
  thinking?: boolean
  env: NodeJS.ProcessEnv
  system: string
  /** Messages in the conversation before this turn. */
  history: number
  /** The whole context, for a fresh process. */
  full: string
  /** Just what's new since `history - 1`, for a process that's in step. */
  next: string
  /** An image sent with this message (base64). */
  image?: { type: string; data: string }
  timeoutMs: number
}

/**
 * Stream one turn's text. Yields text deltas; returns the full text.
 * Throws LlmError on failure (the caller may retry with a one-shot call).
 */
export async function* streamTurn(t: TurnInput): AsyncGenerator<string, string> {
  const r = registry()
  let l = r.live.get(t.key)
  const thinking = t.thinking ?? true
  const reusable = l && !l.dead && !l.busy && l.system === t.system && l.model === t.model && l.thinking === thinking && l.seen === t.history - 1 && t.history > 0
  if (!reusable) {
    if (l) close(t.key)
    l = start(t.key, t.bin, t.system, t.model, thinking, t.env)
  }
  const live = l!
  const content = reusable ? t.next : t.full
  live.busy = true
  live.lastUsed = Date.now()

  // Bridge the process's events to this generator.
  const queue: string[] = []
  let finished: { ok: boolean; message: string } | null = null
  let wake: (() => void) | null = null
  const notify = () => {
    const w = wake
    wake = null
    w?.()
  }
  live.onLine = (ev) => {
    if (ev.type === 'stream_event') {
      const e = ev.event as { type?: string; delta?: { type?: string; text?: string } } | undefined
      if (e?.type === 'content_block_delta' && e.delta?.type === 'text_delta' && e.delta.text) {
        queue.push(e.delta.text)
        notify()
      }
    } else if (ev.type === 'result') {
      finished = { ok: ev.is_error !== true, message: typeof ev.result === 'string' ? ev.result : '' }
      notify()
    }
  }
  const timer = setTimeout(() => {
    finished ??= { ok: false, message: 'timeout' }
    notify()
  }, t.timeoutMs)

  let text = ''
  try {
    const body = t.image
      ? [{ type: 'image', source: { type: 'base64', media_type: t.image.type, data: t.image.data } }, { type: 'text', text: content }]
      : content
    live.proc.stdin.write(`${JSON.stringify({ type: 'user', message: { role: 'user', content: body } })}\n`)
    for (;;) {
      while (queue.length) {
        const d = queue.shift()!
        text += d
        yield d
      }
      if (finished) break
      await new Promise<void>((res) => {
        wake = res
      })
    }
    const f = finished as { ok: boolean; message: string } | null
    if (!f?.ok) {
      close(t.key)
      const msg = f?.message || 'failed'
      if (msg === 'timeout') throw new LlmError('timeout', 'The AI took too long to answer.')
      if (/usage limit|rate limit|429/i.test(msg)) throw new LlmError('limit', msg)
      if (/log ?in|authenticat|unauthori/i.test(msg)) throw new LlmError('not_logged_in', msg)
      throw new LlmError('failed', msg)
    }
    // A reply can arrive without partial events (older CLIs): use the final text.
    if (!text && f.message) {
      text = f.message
      yield f.message
    }
    live.seen = t.history + 1
    return text
  } finally {
    clearTimeout(timer)
    live.onLine = null
    live.busy = false
    live.lastUsed = Date.now()
    // Stopped before the reply finished (the browser left): the process would
    // keep generating a reply nobody hears. Close it; the next turn starts fresh.
    if (!finished) close(t.key)
  }
}
