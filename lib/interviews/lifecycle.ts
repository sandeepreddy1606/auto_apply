/**
 * An interview's lifecycle, kept pure so every rule can be tested:
 *
 *   ready ──begin──▶ live ──(interviewer wraps up | time's up | you end)──▶ ended
 *     │                │                                                      │
 *     │                └─(no one in the room long after the deadline)─▶ expired
 *     └─(never started, a day later)─▶ abandoned            ended/expired ──debrief──▶ scoring ──▶ completed | failed
 *
 * The server owns the clock: the deadline is startedAt + minutes, where
 * startedAt moves forward by any time spent away from the room, so a break
 * doesn't eat the interview. At the deadline the next answer gets the closing
 * turn; after a short grace period answers are refused.
 */
import type { InterviewKind, Session } from './index'

export type SessionStatus = 'ready' | 'live' | 'ended' | 'scoring' | 'completed' | 'failed' | 'expired' | 'abandoned'
export type EndReason = 'completed' | 'time_up' | 'user_ended' | 'abandoned' | 'error'

export const STATUSES: SessionStatus[] = ['ready', 'live', 'ended', 'scoring', 'completed', 'failed', 'expired', 'abandoned']

export const STATUS_LABEL: Record<SessionStatus, string> = {
  ready: 'Not started',
  live: 'In progress',
  ended: 'Awaiting debrief',
  scoring: 'Scoring',
  completed: 'Completed',
  failed: 'Debrief failed',
  expired: 'Expired',
  abandoned: 'Abandoned',
}

/** After the deadline, how long the closing turn may take. */
export const GRACE_MS = 2 * 60_000
/** A live interview nobody has been in for this long after its deadline expires. */
export const EXPIRE_AFTER_MS = 30 * 60_000
/** An interview set up but never started is abandoned after a day. */
export const ABANDON_AFTER_MS = 24 * 3600_000
/** Away from the room longer than this (closed tab, lost connection): that time isn't counted. */
export const PRESENCE_GAP_MS = 60_000
/** How often the room says it's still there. */
export const HEARTBEAT_MS = 20_000
/** Pauses allowed per interview, and how long each may last. */
export const MAX_PAUSES = 2
export const MAX_PAUSE_MS = 5 * 60_000
/** A debrief still being written after this long has failed (the worker may be down). */
export const SCORING_TIMEOUT_MS = 5 * 60_000

/** Where a session is, for old sessions stored before statuses existed too. */
export function statusOf(s: Session): SessionStatus {
  if (s.status) return s.status
  if (s.feedback) return 'completed'
  if (s.endedAt || s.done) return 'ended'
  return s.messages.length ? 'live' : 'ready'
}

const MOVES: Record<SessionStatus, SessionStatus[]> = {
  ready: ['live', 'abandoned', 'ended'],
  live: ['ended', 'expired'],
  ended: ['scoring'],
  expired: ['scoring'],
  scoring: ['completed', 'failed'],
  failed: ['scoring'],
  completed: [],
  abandoned: [],
}

export function canMove(from: SessionStatus, to: SessionStatus): boolean {
  return from === to || MOVES[from].includes(to)
}

/** Still taking answers. */
export const isOpen = (st: SessionStatus) => st === 'ready' || st === 'live'
/** Over, with a transcript worth a debrief. */
export const canDebrief = (s: Session) => ['ended', 'expired', 'failed'].includes(statusOf(s)) && s.messages.some((m) => m.role === 'candidate' && !m.hint)

export function deadlineOf(s: Session): number {
  return Date.parse(s.startedAt) + s.minutes * 60_000
}

/** How long the current pause has lasted so far (capped: a pause can't outlast MAX_PAUSE_MS). */
export function pausedMs(s: Session, now: number): number {
  return s.pausedAt ? Math.max(0, Math.min(now - Date.parse(s.pausedAt), MAX_PAUSE_MS)) : 0
}

/** Time left on the clock now; a pause stops it. */
export function timeLeftMs(s: Session, now: number): number {
  return deadlineOf(s) + pausedMs(s, now) - now
}

/** Why a pause isn't possible right now, or null. */
export function cannotPause(s: Session, now: number): string | null {
  if (statusOf(s) !== 'live') return 'Only an interview in progress can be paused.'
  if (s.pausedAt) return 'The interview is already paused.'
  if ((s.pauses ?? 0) >= MAX_PAUSES) return `You’ve used both pauses for this interview.`
  if (timeLeftMs(s, now) <= 0) return 'Time is up: the interview is closing.'
  return null
}

/** Resume: the clock moves forward by the pause, so paused time isn't counted. */
export function resumedStart(s: Session, now: number): string {
  return new Date(Date.parse(s.startedAt) + pausedMs(s, now)).toISOString()
}

/** A debrief that has been "scoring" too long: treat it as failed so it can be tried again. */
export function scoringStuck(s: Session, now: number): boolean {
  return statusOf(s) === 'scoring' && now - Date.parse(s.scoringAt ?? s.endedAt ?? s.startedAt) > SCORING_TIMEOUT_MS
}

/** running: normal turns · closing: time's up, the next turn closes · over: past the grace period */
export function timeState(s: Session, now: number): 'running' | 'closing' | 'over' {
  if (statusOf(s) === 'ready') return 'running'
  const d = deadlineOf(s) + pausedMs(s, now)
  if (now < d) return 'running'
  return now < d + GRACE_MS ? 'closing' : 'over'
}

/**
 * Where the clock should start from when the candidate (re)joins now.
 * Before the first answer it starts now. After that, time away from the room
 * (since they were last seen, or their last message) doesn't count; a short
 * drop (a refresh) keeps it running.
 */
export function clockOnJoin(s: Session, now: Date): string {
  if (!s.messages.some((m) => m.role === 'candidate')) return now.toISOString()
  const last = s.messages[s.messages.length - 1]
  const seen = Date.parse(s.lastSeenAt ?? last.at)
  const away = now.getTime() - seen
  if (!Number.isFinite(seen) || away < PRESENCE_GAP_MS) return s.startedAt
  const used = Math.max(0, seen - Date.parse(s.startedAt))
  return new Date(now.getTime() - used).toISOString()
}

/** Housekeeping for one session: what it should become now, if anything. */
export function sweepTo(s: Session, now: number): { status: SessionStatus; reason: EndReason } | null {
  const st = statusOf(s)
  if (st === 'ready' && now - Date.parse(s.createdAt ?? s.startedAt) > ABANDON_AFTER_MS) return { status: 'abandoned', reason: 'abandoned' }
  if (st === 'live') {
    const seen = Date.parse(s.lastSeenAt ?? s.messages.at(-1)?.at ?? s.startedAt)
    if (now > deadlineOf(s) + EXPIRE_AFTER_MS && now - seen > EXPIRE_AFTER_MS) {
      return s.messages.some((m) => m.role === 'candidate') ? { status: 'expired', reason: 'time_up' } : { status: 'abandoned', reason: 'abandoned' }
    }
  }
  return null
}

// ---------- the history list ----------

export const PAGE_SIZES = [10, 20, 50]
export type HistorySort = 'newest' | 'oldest' | 'score'

export interface HistoryQuery {
  page: number
  size: number
  kind: InterviewKind | null
  status: SessionStatus | null
  /** ISO day bounds, inclusive. */
  from: string | null
  to: string | null
  q: string
  sort: HistorySort
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

/** Read the list's filters from the URL; anything odd falls back to a safe default. */
export function parseHistoryQuery(p: URLSearchParams, kinds: readonly string[]): HistoryQuery {
  const int = (v: string | null, d: number) => (v && /^\d+$/.test(v) ? Number(v) : d)
  const size = PAGE_SIZES.includes(int(p.get('size'), 10)) ? int(p.get('size'), 10) : 10
  const kind = p.get('kind')
  const status = p.get('status')
  const day = (v: string | null) => (v && ISO_DAY.test(v) && !Number.isNaN(Date.parse(v)) ? v : null)
  const sort = p.get('sort')
  return {
    page: Math.max(1, Math.min(10_000, int(p.get('page'), 1))),
    size,
    kind: kind && kinds.includes(kind) ? (kind as InterviewKind) : null,
    status: status && (STATUSES as string[]).includes(status) ? (status as SessionStatus) : null,
    from: day(p.get('from')),
    to: day(p.get('to')),
    q: (p.get('q') ?? '').replace(/\s+/g, ' ').trim().slice(0, 80),
    sort: sort === 'oldest' || sort === 'score' ? sort : 'newest',
  }
}

/** Minutes the interview took (or has taken), for the list. */
export function durationMin(s: Session, now: number): number | null {
  if (statusOf(s) === 'ready') return null
  const end = s.endedAt ? Date.parse(s.endedAt) : Math.min(now, Date.parse(s.lastSeenAt ?? s.messages.at(-1)?.at ?? s.startedAt))
  return Math.max(0, Math.round((end - Date.parse(s.startedAt)) / 60_000))
}
