'use client'

/**
 * The room's integrity monitor: collects observations (instant events and
 * episodes with a start and an end), and sends them to the server in small
 * batches. Metadata only: never typed text, clipboard content, audio or video.
 *
 * One monitor per page; the room starts it for its interview and stops it
 * when it closes (the last batch goes out with `keepalive`). The heartbeat
 * carries `beat()`, so the server can tell when monitoring went quiet.
 */
import type { EventInput, EventType } from '@/lib/interviews/integrity'

import { tabId } from '../live'

const FLUSH_MS = 10_000
const MAX_QUEUE = 500

type Details = EventInput['details']

class Monitor {
  private id: string | null = null
  private queue: EventInput[] = []
  private open = new Map<string, { type: EventType; at: number; details?: Details }>()
  private timer: ReturnType<typeof setInterval> | null = null
  private sending = false
  /** Events the server has accepted. */
  private sent = 0
  /** Until then, focus changes are ours (a screen-share picker, a permission prompt), not the candidate's. */
  private expectUntil = 0

  get running() {
    return this.id !== null
  }

  start(interviewId: string) {
    if (this.id === interviewId) return
    this.stop()
    this.id = interviewId
    this.timer = setInterval(() => void this.flush(), FLUSH_MS)
  }

  /** Close open episodes, send what's left, and stop. */
  stop() {
    if (!this.id) return
    for (const key of [...this.open.keys()]) this.end(key)
    void this.flush(true)
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    this.id = null
  }

  /** Something happened, once. */
  emit(type: EventType, details?: Details, opts: { ms?: number; at?: number; confidence?: number } = {}) {
    if (!this.id) return
    this.push({
      id: crypto.randomUUID(), type, at: new Date(opts.at ?? Date.now()).toISOString(),
      ...(opts.ms != null ? { ms: Math.round(opts.ms) } : {}), ...(opts.confidence != null ? { confidence: opts.confidence } : {}),
      ...(details ? { details } : {}),
    })
  }

  /** An episode starts (focus lost, face missing…). A second begin with the same key is ignored. */
  begin(key: string, type: EventType, details?: Details, at = Date.now()) {
    if (!this.id || this.open.has(key)) return
    this.open.set(key, { type, at, details })
  }

  /** The episode ends (now, or at `at`); returns how long it lasted (0 if none was open). */
  end(key: string, at = Date.now()): number {
    const ep = this.open.get(key)
    if (!ep) return 0
    this.open.delete(key)
    const ms = Math.max(0, at - ep.at)
    this.emit(ep.type, ep.details, { at: ep.at, ms })
    return ms
  }

  isOpen(key: string) {
    return this.open.has(key)
  }

  /** The next few seconds of focus changes come from us (a picker or prompt we opened). */
  expectFocusChange(ms = 15_000) {
    this.expectUntil = Date.now() + ms
  }

  get expectingFocusChange() {
    return Date.now() < this.expectUntil
  }

  private nudgers = new Set<(text: string) => void>()

  /** A short note for the candidate (shown by the room). */
  nudge(text: string) {
    this.nudgers.forEach((f) => f(text))
  }

  onNudge(f: (text: string) => void): () => void {
    this.nudgers.add(f)
    return () => this.nudgers.delete(f)
  }

  /** For the heartbeat. Null when not monitoring. */
  beat(): { sent: number } | null {
    return this.id ? { sent: this.sent } : null
  }

  private push(e: EventInput) {
    this.queue.push(e)
    if (this.queue.length > MAX_QUEUE) this.queue.splice(0, this.queue.length - MAX_QUEUE)
  }

  async flush(final = false) {
    if (!this.id || this.sending || !this.queue.length) return
    const id = this.id
    const batch = this.queue.splice(0, 50)
    this.sending = true
    try {
      const res = await fetch(`/api/interviews/${id}/events`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tab: tabId(), events: batch }),
        keepalive: final,
      })
      if (res.ok) this.sent += batch.length
      // The interview ended or moved to another tab: these can't be stored any more.
      else if (res.status !== 409 && res.status !== 404) this.queue.unshift(...batch)
    } catch {
      this.queue.unshift(...batch)
    } finally {
      this.sending = false
    }
    if (!final && this.queue.length >= 50) void this.flush()
  }
}

const g = globalThis as unknown as { __ivMonitor?: Monitor }
export const monitor: Monitor = (g.__ivMonitor ??= new Monitor())
