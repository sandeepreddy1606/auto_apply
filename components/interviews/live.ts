'use client'

/**
 * The browser side of an interview's lifecycle: this tab's id, the calls that
 * join, keep alive, end and score an interview, the server's clock, and the
 * opening question prepared during the device check.
 */
import { request } from '@/lib/api'

import { streamTurn } from './turnClient'
import type { LiveSession } from './turnClient'

export type { LiveSession } from './turnClient'

/** This tab's id. Kept for the tab's lifetime (a refresh keeps it; a new tab gets its own). */
export function tabId(): string {
  try {
    let t = window.sessionStorage.getItem('interview-tab')
    if (!t) {
      t = crypto.randomUUID()
      window.sessionStorage.setItem('interview-tab', t)
    }
    return t
  } catch {
    const w = window as unknown as { __ivTab?: string }
    return (w.__ivTab ??= crypto.randomUUID())
  }
}

export const newTurnId = () => crypto.randomUUID()

const patch = (id: string, action: string, extra: Record<string, unknown> = {}) =>
  request<LiveSession>(`/api/interviews/${id}`, { method: 'PATCH', body: JSON.stringify({ action, tab: tabId(), ...extra }) })

export const live = {
  get: (id: string) => request<LiveSession>(`/api/interviews/${id}`),
  begin: (id: string, takeover = false) => patch(id, 'begin', { takeover }),
  /** `mon`: the room's integrity monitor is running (null when it isn't). */
  heartbeat: (id: string, mon: { sent: number } | null) => patch(id, 'heartbeat', { mon }),
  /** End it without the debrief (from any tab). */
  end: (id: string) => patch(id, 'end'),
  debrief: (id: string) => request<LiveSession>(`/api/interviews/${id}/feedback`, { method: 'POST', body: JSON.stringify({ tab: tabId() }) }),
}

/** How far the server's clock is ahead of this computer's (ms). */
export const clockOffset = (s: LiveSession) => (s.serverNow ? Date.parse(s.serverNow) - Date.now() : 0)

// ---------- the opening question, prepared while you check your devices ----------

export interface Opener {
  /** Sentences spoken so far. */
  said: string[]
  /** Called for each new sentence while it streams. */
  onSay: ((x: string) => void) | null
  /** The saved session, or null if it failed (see error). */
  done: Promise<LiveSession | null>
  state: 'preparing' | 'ready' | 'failed'
  error: string
  listeners: Set<() => void>
}

const openers = new Map<string, Opener>()

/** Start (or reuse) preparing the opening of interview `id`. */
export function prepareOpening(id: string): Opener {
  const have = openers.get(id)
  if (have && have.state !== 'failed') return have
  const o: Opener = { said: [], onSay: null, done: Promise.resolve(null), state: 'preparing', error: '', listeners: new Set() }
  const notify = () => o.listeners.forEach((f) => f())
  o.done = streamTurn(id, { opening: true }, (x) => {
    o.said.push(x)
    o.onSay?.(x)
  }, { tab: tabId(), idleMs: 90_000 })
    .then((s) => {
      o.state = 'ready'
      notify()
      return s
    })
    .catch((e: Error) => {
      o.state = 'failed'
      o.error = e.message
      notify()
      return null
    })
  openers.set(id, o)
  return o
}

/** Take the prepared opening for the room (it isn't reused afterwards). */
export function takeOpening(id: string): Opener | null {
  const o = openers.get(id) ?? null
  openers.delete(id)
  return o
}
