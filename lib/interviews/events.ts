/**
 * The integrity log of an interview (table interview_events, migration 14):
 * observations from the browser (checked by cleanEvents) and from the server
 * (presence, rejoins, tab moves, monitoring that went quiet). Append-only:
 * there is no route that edits or deletes an event, and a re-sent batch is
 * ignored by the (session_id, event_id) key.
 */
import crypto from 'node:crypto'

import type { Session } from '@/lib/interviews'
import { parseJson, sql } from '@/lib/server/db'
import { HttpError } from '@/lib/server/http'
import { currentUserId } from '@/lib/server/tenant'

import { categoryOf, cleanEvents, integrityOf, MAX_EVENTS_PER_INTERVIEW, severityOf } from './integrity'
import type { EventInput, EventType, Integrity, IntegrityEvent } from './integrity'
import { statusOf } from './lifecycle'

/** Events may still arrive this long after the interview ended (the last batch in flight). */
const LATE_MS = 5 * 60_000

async function insert(sessionId: string, userId: number, e: EventInput, source: 'browser' | 'server'): Promise<void> {
  const ms = e.ms ?? null
  const ended = ms != null ? new Date(Date.parse(e.at) + ms).toISOString() : null
  await sql.run(
    `INSERT INTO interview_events (session_id, user_id, event_id, category, type, severity, source, started_at, ended_at, duration_ms, confidence, details, received_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (session_id, event_id) DO NOTHING`,
    [
      sessionId, userId, e.id, categoryOf(e.type), e.type, severityOf(e.type, e.ms ?? 0), source, e.at, ended, ms,
      e.confidence ?? null, e.details ? JSON.stringify(e.details) : null, new Date().toISOString(),
    ],
  )
}

/** Something the server observed itself. */
export async function addServerEvent(
  sessionId: string,
  type: EventType,
  at: Date | string,
  opts: { ms?: number; details?: EventInput['details']; userId?: number } = {},
): Promise<void> {
  await insert(sessionId, opts.userId ?? currentUserId(), {
    id: `srv-${crypto.randomUUID()}`, type, at: new Date(at).toISOString(),
    ...(opts.ms != null ? { ms: Math.round(opts.ms) } : {}), ...(opts.details ? { details: opts.details } : {}),
  }, 'server')
}

/**
 * A batch from the browser. Only the tab holding the interview may report, only
 * while it runs (or just after), and only within its time window.
 */
export async function recordBrowserEvents(s: Session, tab: string, raw: unknown): Promise<{ accepted: number }> {
  const st = statusOf(s)
  const now = Date.now()
  const endedAt = s.endedAt ? Date.parse(s.endedAt) : null
  const open = st === 'live' || (endedAt != null && now - endedAt < LATE_MS)
  if (!open) throw new HttpError(409, 'This interview isn’t running.', 'ended')
  if (s.lease && s.lease !== tab) throw new HttpError(409, 'This interview is open in another tab or window.', 'other_tab')
  const events = cleanEvents(raw, { from: Date.parse(s.startedAt), to: now })
  if (!events.length) return { accepted: 0 }
  const have = Number((await sql.one('SELECT COUNT(*) AS n FROM interview_events WHERE session_id = ?', [s.id]))?.n ?? 0)
  const room = Math.max(0, MAX_EVENTS_PER_INTERVIEW - have)
  const take = events.slice(0, room)
  for (const e of take) await insert(s.id, currentUserId(), e, 'browser')
  return { accepted: take.length }
}

/** An interview's events, oldest first (only its owner's). */
export async function eventsOf(sessionId: string): Promise<IntegrityEvent[]> {
  const rows = await sql.all(
    'SELECT * FROM interview_events WHERE session_id = ? AND user_id = ? ORDER BY started_at, id',
    [sessionId, currentUserId()],
  )
  return rows.map((r) => ({
    id: String(r.event_id),
    type: String(r.type) as EventType,
    category: categoryOf(String(r.type) as EventType),
    severity: String(r.severity) as IntegrityEvent['severity'],
    source: String(r.source) as IntegrityEvent['source'],
    at: String(r.started_at),
    ...(r.duration_ms != null ? { ms: Number(r.duration_ms) } : {}),
    ...(r.confidence != null ? { confidence: Number(r.confidence) } : {}),
    ...(r.details ? { details: parseJson<Record<string, string | number | boolean>>(r.details) ?? undefined } : {}),
  }))
}

/** The log and what it adds up to. */
export async function integrityReport(sessionId: string): Promise<{ events: IntegrityEvent[]; summary: Integrity }> {
  const events = await eventsOf(sessionId)
  return { events, summary: integrityOf(events) }
}
