'use client'

/**
 * Run one streamed interviewer turn (POST /api/interviews/:id/turn): calls
 * onSay for each spoken sentence as it arrives and resolves with the saved
 * session. Errors (before or during the stream) reject with a TurnError that
 * carries the server's reason code ("time_up", "busy", "other_tab", …).
 *
 * The request can be cancelled (signal), and gives up if nothing arrives for
 * `idleMs`, so the room never waits forever on a stalled reply.
 */
import { signalUnauthorized } from '@/lib/api'
import type { ScreenShot, Session, VoiceStats } from '@/lib/interviews'

export type TurnBody =
  | { opening: true }
  | { text: string; hint: boolean; code?: string; run?: string; voice?: VoiceStats | null; final?: boolean; screen?: ScreenShot }

/** A session as the API returns it: with the server's clock. */
export type LiveSession = Session & { serverNow: string; /** While scoring: is the worker that writes the debrief running? */ worker?: 'ok' | 'down' }

export class TurnError extends Error {
  status: number
  code?: string
  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'TurnError'
    this.status = status
    if (code) this.code = code
  }
}

export interface TurnOptions {
  tab: string
  /** The answer's id: sending the same answer again returns the saved reply. */
  turnId?: string
  signal?: AbortSignal
  /** Give up when nothing has arrived for this long (default 60 s). */
  idleMs?: number
}

export async function streamTurn(id: string, body: TurnBody, onSay: (sentence: string) => void, opts: TurnOptions): Promise<LiveSession> {
  const ctl = new AbortController()
  const abort = () => ctl.abort()
  opts.signal?.addEventListener('abort', abort)
  let idle: ReturnType<typeof setTimeout> | undefined
  let stalled = false
  const arm = () => {
    clearTimeout(idle)
    idle = setTimeout(() => {
      stalled = true
      ctl.abort()
    }, opts.idleMs ?? 60_000)
  }
  arm()
  try {
    let res: Response
    try {
      res = await fetch(`/api/interviews/${id}/turn`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, tab: opts.tab, ...(opts.turnId ? { turnId: opts.turnId } : {}) }),
        signal: ctl.signal,
      })
    } catch {
      throw stalled ? new TurnError('The interviewer took too long to answer. Send it again.', 504, 'stalled') : new TurnError('Couldn’t reach the interviewer. Check your connection.', 0, opts.signal?.aborted ? 'aborted' : 'network')
    }
    signalUnauthorized(`/api/interviews/${id}/turn`, res.status)
    if (!res.ok || !res.body) {
      const j = await res.json().catch(() => null) as { detail?: string; code?: string } | null
      throw new TurnError(j?.detail || 'The interviewer couldn’t answer. Please try again.', res.status, j?.code)
    }
    const reader = res.body.getReader()
    const dec = new TextDecoder()
    let buf = ''
    let session: LiveSession | null = null
    for (;;) {
      let chunk: ReadableStreamReadResult<Uint8Array>
      try {
        chunk = await reader.read()
      } catch {
        throw stalled ? new TurnError('The interviewer took too long to answer. Send it again.', 504, 'stalled') : new TurnError('The connection dropped mid-reply. Send it again.', 0, opts.signal?.aborted ? 'aborted' : 'network')
      }
      arm()
      if (chunk.value) buf += dec.decode(chunk.value, { stream: true })
      let i
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim()
        buf = buf.slice(i + 1)
        if (!line) continue
        const ev = JSON.parse(line) as { say?: string; session?: LiveSession; error?: string; status?: number; code?: string }
        if (ev.error) throw new TurnError(ev.error, ev.status ?? 500, ev.code)
        if (ev.say) onSay(ev.say)
        if (ev.session) session = ev.session
      }
      if (chunk.done) break
    }
    if (!session) throw new TurnError('The interviewer couldn’t answer. Please try again.', 500)
    return session
  } finally {
    clearTimeout(idle)
    opts.signal?.removeEventListener('abort', abort)
  }
}
