/**
 * Server side of mock interviews: one row per interview (migration 13), the
 * lifecycle (lifecycle.ts), turns, and the debrief.
 *
 * Storage: the searchable fields are columns (status, kind, times, score); the
 * whole session is the JSON in `data`. A user's interviews from the old
 * one-list kv storage are imported the first time they're read.
 *
 * Every change to one interview goes through `change()`, which re-reads the
 * row and applies the edit under a per-interview lock, so two requests can't
 * overwrite each other's work (a turn saving while the clock is restarted).
 *
 * Turns stream: the reply is plain tagged text (turn-stream.ts), spoken from
 * the first sentence. The server owns the clock: once the time is up the next
 * answer gets the closing turn, and after a short grace answers are refused.
 * Only the tab holding the interview's lease may send turns. A retried turn
 * (same id) returns the saved reply instead of answering twice.
 *
 * The debrief is a background task (the worker's llm lane): asking twice
 * doesn't write it twice, and closing the tab doesn't lose it.
 */
import crypto from 'node:crypto'

import { getJob } from '@/lib/jobs/store'
import { generateJson, LlmError, streamText } from '@/lib/llm/provider'
import { getDefaultBase, getDefaultFacts } from '@/lib/resume/store'
import { parseJson, sql } from '@/lib/server/db'
import { HttpError } from '@/lib/server/http'
import { currentUserId, isMultiUser, maybeUserId } from '@/lib/server/tenant'
import { enqueue, kvGet, kvSet } from '@/lib/tasks/queue'
import type { FactBank } from '@/lib/types'

import {
  answerText, dailyLimit, HEARTBEAT_MS, deadlineOf, MAX_PAUSE_MS, pausedMs, resumedStart, scoringStuck, feedbackPrompt, feedbackSchema, feedbackSystem, interviewerPrompt, interviewerSystem,
  KINDS, MAX_TURNS, newSession, nextTurnPrompt, normalizeSessions, NEEDS_RESUME, PRESENCE_GAP_MS, STAGES, statusOf, summaryOf, sweepTo,
  timeState, validateFeedback,
} from '@/lib/interviews'
import type { EndReason, HistoryQuery, NewSessionInput, ScreenShot, Session, SessionContext, SessionStatus, SessionSummary, Turn, VoiceStats, Message } from '@/lib/interviews'

import { addServerEvent } from './events'
import { resumeText } from './resumes'
import { TurnReader } from './turn-stream'

const OLD_KEY = 'interviews.sessions'
const IMPORTED_KEY = 'interviews.imported_v1'

// ---------- rows ----------

const scoreOf = (s: Session): number | null => {
  const sc = s.feedback?.scores ?? []
  return sc.length ? Math.round((sc.reduce((n, x) => n + x.score, 0) / sc.length) * 10) / 10 : null
}

function fromRow(r: Record<string, unknown>): Session | null {
  const s = parseJson<Session>(r.data)
  if (!s || !normalizeSessions([s]).length) return null
  // The columns are authoritative for what housekeeping may change without the JSON.
  return { ...s, status: String(r.status) as SessionStatus, ...(r.end_reason ? { endReason: String(r.end_reason) as EndReason } : {}), endedAt: (r.ended_at as string) ?? s.endedAt ?? null }
}

async function writeRow(s: Session, userId = currentUserId()): Promise<void> {
  const st = statusOf(s)
  const params = [
    s.id, userId, s.kind, s.topic, s.mode ?? null, st, s.endReason ?? null, s.createdAt ?? s.startedAt, s.startedAt,
    st === 'live' ? new Date(deadlineOf(s)).toISOString() : null, s.endedAt ?? null, s.lastSeenAt ?? null, scoreOf(s),
    s.feedback?.verdict ?? null, s.jobTitle ?? null, JSON.stringify({ ...s, status: st }),
  ]
  await sql.run(
    `INSERT INTO interview_sessions (id, user_id, kind, topic, mode, status, end_reason, created_at, started_at, deadline_at, ended_at, last_seen_at, score, verdict, job_title, data)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET kind = EXCLUDED.kind, topic = EXCLUDED.topic, mode = EXCLUDED.mode, status = EXCLUDED.status,
       end_reason = EXCLUDED.end_reason, started_at = EXCLUDED.started_at, deadline_at = EXCLUDED.deadline_at, ended_at = EXCLUDED.ended_at,
       last_seen_at = EXCLUDED.last_seen_at, score = EXCLUDED.score, verdict = EXCLUDED.verdict, job_title = EXCLUDED.job_title, data = EXCLUDED.data
     WHERE interview_sessions.user_id = EXCLUDED.user_id`,
    params,
  )
}

/** Bring a user's interviews over from the old one-list storage, once. */
const importedFor = ((globalThis as unknown as { __ivImported?: Set<number> }).__ivImported ??= new Set<number>())
async function ensureImported(): Promise<void> {
  const uid = currentUserId()
  if (importedFor.has(uid)) return
  if (!(await kvGet(IMPORTED_KEY))?.value) {
    const old = normalizeSessions((await kvGet<unknown>(OLD_KEY))?.value)
    for (const s of old) {
      const exists = await sql.one('SELECT id FROM interview_sessions WHERE id = ?', [s.id])
      if (!exists) await writeRow({ ...s, status: statusOf(s), createdAt: s.createdAt ?? s.startedAt })
    }
    await kvSet(IMPORTED_KEY, { at: new Date().toISOString(), count: old.length })
  }
  importedFor.add(uid)
}

export async function getSession(id: string): Promise<Session> {
  await ensureImported()
  const r = await sql.one('SELECT * FROM interview_sessions WHERE id = ? AND user_id = ?', [id, currentUserId()])
  const s = r ? fromRow(r) : null
  if (!s) throw new HttpError(404, 'No interview with this id.', 'not_found')
  return s
}

/** One change to one interview at a time (in this process): re-read, edit, save. */
const locks = ((globalThis as unknown as { __ivLocks?: Map<string, Promise<unknown>> }).__ivLocks ??= new Map())
async function change(id: string, edit: (s: Session) => Session | Promise<Session>): Promise<Session> {
  const key = `${currentUserId()}:${id}`
  const prev = locks.get(key) ?? Promise.resolve()
  const run = prev.catch(() => {}).then(async () => {
    const next = await edit(await getSession(id))
    await writeRow(next)
    return next
  })
  locks.set(key, run)
  try {
    return await run
  } finally {
    if (locks.get(key) === run) locks.delete(key)
  }
}

// ---------- the list ----------

export interface HistoryPage {
  items: SessionSummary[]
  total: number
  page: number
  size: number
}

/** The history list: filtered, sorted and paged in SQL. */
export async function listHistory(q: HistoryQuery): Promise<HistoryPage> {
  await ensureImported()
  const where = ['user_id = ?']
  const params: (string | number)[] = [currentUserId()]
  if (q.kind) {
    where.push('kind = ?')
    params.push(q.kind)
  }
  if (q.status) {
    where.push('status = ?')
    params.push(q.status)
  }
  if (q.from) {
    where.push('created_at >= ?')
    params.push(new Date(`${q.from}T00:00:00`).toISOString())
  }
  if (q.to) {
    where.push('created_at < ?')
    params.push(new Date(new Date(`${q.to}T00:00:00`).getTime() + 86_400_000).toISOString())
  }
  if (q.q) {
    // Words match the round, topic or job; round names are matched by their label too.
    const like = `%${q.q.toLowerCase()}%`
    const kinds = Object.entries(KINDS).filter(([, k]) => k.label.toLowerCase().includes(q.q.toLowerCase())).map(([id]) => id)
    where.push(`(lower(topic) LIKE ? OR lower(coalesce(job_title, '')) LIKE ?${kinds.length ? ` OR kind IN (${kinds.map(() => '?').join(', ')})` : ''})`)
    params.push(like, like, ...kinds)
  }
  const order = q.sort === 'oldest' ? 'created_at ASC' : q.sort === 'score' ? 'CASE WHEN score IS NULL THEN 1 ELSE 0 END, score DESC, created_at DESC' : 'created_at DESC'
  const total = Number((await sql.one(`SELECT COUNT(*) AS n FROM interview_sessions WHERE ${where.join(' AND ')}`, params))?.n ?? 0)
  const rows = await sql.all(
    `SELECT * FROM interview_sessions WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`,
    [...params, q.size, (q.page - 1) * q.size],
  )
  return { items: rows.map(fromRow).filter((s): s is Session => Boolean(s)).map(summaryOf), total, page: q.page, size: q.size }
}

/** Every interview's summary (for progress per round and the dashboard banner). Newest first. */
export async function allSummaries(limit = 500): Promise<SessionSummary[]> {
  await ensureImported()
  const rows = await sql.all('SELECT * FROM interview_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT ?', [currentUserId(), limit])
  return rows.map(fromRow).filter((s): s is Session => Boolean(s)).map(summaryOf)
}

const asHttp = (e: unknown): unknown =>
  // For customers the message is already a friendly one (lib/llm/public.ts).
  e instanceof LlmError ? new HttpError(e.code === 'cap' ? 429 : 503, e.message) : e

// ---------- what the interviewer knows about the candidate ----------

/** The resume, compact: roles with their strongest lines, projects and skills. */
export function resumeContext(f: FactBank): string {
  const lines: string[] = []
  if (f.summary) lines.push(`Summary: ${f.summary.slice(0, 400)}`)
  if (f.experience.length) {
    lines.push('Experience:')
    for (const e of f.experience.slice(0, 5)) {
      lines.push(`- ${e.title} at ${e.org}${e.dates ? ` (${e.dates})` : ''}`)
      for (const b of e.bullets.slice(0, 3)) lines.push(`  • ${b.text.slice(0, 220)}`)
    }
  }
  if (f.projects.length) {
    lines.push('Projects:')
    for (const p of f.projects.slice(0, 4)) {
      lines.push(`- ${p.title}${p.stack.length ? ` (${p.stack.slice(0, 6).join(', ')})` : ''}`)
      for (const b of p.bullets.slice(0, 2)) lines.push(`  • ${b.text.slice(0, 200)}`)
    }
  }
  const skills = f.skills.flatMap((g) => g.items)
  if (skills.length) lines.push(`Skills: ${[...new Set(skills)].slice(0, 40).join(', ')}`)
  return lines.join('\n')
}

/** The chosen resume as text for the interviewer, and how to name it. */
async function resumeFor(choice: string): Promise<{ text: string; label: string } | null> {
  if (choice === 'none') return null
  if (choice === 'default') {
    const facts = await getDefaultFacts().catch(() => null)
    if (facts) return { text: resumeContext(facts), label: (await getDefaultBase().catch(() => null))?.name || 'Your main resume' }
    // No LaTeX resume: fall back to your default PDF, if any.
    return resumeText('pdf:default').catch(() => null)
  }
  return resumeText(choice)
}

async function contextFor(input: NewSessionInput): Promise<SessionContext> {
  const parts: string[] = []
  let jobTitle = ''
  let resumeLabel = ''
  if (input.resume !== 'none') {
    const r = await resumeFor(input.resume)
    if (r) {
      parts.push(`The candidate's resume (${r.label}):\n${r.text.slice(0, 6000)}`)
      resumeLabel = r.label
    } else if (NEEDS_RESUME.has(input.kind)) {
      throw new HttpError(400, 'Add or choose a resume first: a resume deep-dive asks about your own projects.', 'no_resume')
    }
  }
  if (input.jobId) {
    const job = await getJob(input.jobId).catch(() => null)
    if (job) {
      jobTitle = `${job.title} at ${job.company_name}`
      const req = job.keywords ? [...job.keywords.required, ...job.keywords.preferred].slice(0, 20).join(', ') : ''
      parts.push(
        [`The job they are practising for: ${jobTitle}${job.location ? ` (${job.location})` : ''}`, req ? `Skills it asks for: ${req}` : '', job.description_text ? `Description (excerpt):\n${job.description_text.slice(0, 2500)}` : '']
          .filter(Boolean)
          .join('\n'),
      )
    }
  }
  return { context: parts.join('\n\n'), jobTitle, ...(resumeLabel ? { resumeLabel } : {}) }
}

// ---------- the lifecycle ----------

/** Interviews started (joined) since local midnight; set-ups never started don't count. */
async function startedTodayCount(): Promise<number> {
  const midnight = new Date()
  midnight.setHours(0, 0, 0, 0)
  const r = await sql.one(
    "SELECT COUNT(*) AS n FROM interview_sessions WHERE user_id = ? AND status NOT IN ('ready', 'abandoned') AND started_at >= ?",
    [currentUserId(), midnight.toISOString()],
  )
  return Number(r?.n ?? 0)
}

/** Today's allowance: the limit (0 = unlimited) and how many were started. */
export async function dailyAllowance(): Promise<{ limit: number; used: number }> {
  await ensureImported()
  const limit = dailyLimit(isMultiUser(), process.env.INTERVIEW_DAILY_LIMIT)
  return { limit, used: limit > 0 ? await startedTodayCount() : 0 }
}

async function checkDailyLimit(): Promise<void> {
  const limit = dailyLimit(isMultiUser(), process.env.INTERVIEW_DAILY_LIMIT)
  if (limit > 0 && (await startedTodayCount()) >= limit) {
    throw new HttpError(429, `You’ve started ${limit} practice interviews today, the daily limit. You can start more tomorrow.`, 'daily_limit')
  }
}

/**
 * The interview in progress (live), other than `except`, if any. One whose
 * time has run out, or that housekeeping would close, is ended on the way, so
 * it never blocks a new one. (Time away counts, so the clock tells.)
 */
export async function activeInterview(except = ''): Promise<Session | null> {
  await ensureImported()
  const rows = await sql.all("SELECT * FROM interview_sessions WHERE user_id = ? AND status = 'live' AND id <> ? ORDER BY started_at DESC", [currentUserId(), except])
  const now = Date.now()
  for (const r of rows) {
    const s = fromRow(r)
    if (!s || statusOf(s) !== 'live') continue
    const swept = sweepTo(s, now)
    if (swept || timeState(s, now) === 'over') {
      await change(s.id, (cur) => {
        if (statusOf(cur) !== 'live') return cur
        return swept ? { ...cur, status: swept.status, endReason: swept.reason, endedAt: cur.endedAt ?? new Date(now).toISOString() } : endedNow(cur, 'time_up', now)
      })
      closeLive(s.id)
      continue
    }
    return s
  }
  return null
}

const inProgress = () =>
  new HttpError(409, 'You have an interview in progress. Rejoin it or end it before starting another.', 'in_progress')

/** Set up an interview (status ready). No AI call; the opening is prepared during the device check. */
export async function createSession(input: NewSessionInput): Promise<Session> {
  await ensureImported()
  if (await activeInterview()) throw inProgress()
  await checkDailyLimit()
  const s = newSession(input, crypto.randomUUID(), new Date().toISOString(), await contextFor(input))
  await writeRow(s)
  return s
}

const otherTab = () => new HttpError(409, 'This interview is open in another tab or window.', 'other_tab')

/** Someone else's tab holds the interview and was seen recently. */
const heldElsewhere = (s: Session, tab: string, now: number) =>
  Boolean(s.lease && s.lease !== tab && s.lastSeenAt && now - Date.parse(s.lastSeenAt) < PRESENCE_GAP_MS)

/**
 * Join (or rejoin) the interview from this tab. The clock starts on the first
 * join and never stops after that: time away from the room counts, and is
 * recorded. The tab gets the lease; `takeover` moves it here from another tab.
 */
export async function beginSession(id: string, tab: string, takeover = false): Promise<Session> {
  const now = Date.now()
  const before = await getSession(id)
  const first = statusOf(before) === 'ready'
  if (await activeInterview(id)) throw inProgress()
  if (first) await checkDailyLimit()
  const s = await change(id, (s) => {
    const st = statusOf(s)
    if (st !== 'ready' && st !== 'live') return s
    if (!takeover && heldElsewhere(s, tab, now)) throw otherTab()
    const startedAt = st === 'ready' ? new Date(now).toISOString() : s.startedAt
    return { ...s, status: 'live', startedAt, lease: tab, lastSeenAt: new Date(now).toISOString() }
  })
  if (!first && statusOf(before) === 'live') {
    const seen = Date.parse(before.lastSeenAt ?? before.startedAt)
    if (Number.isFinite(seen) && now - seen >= PRESENCE_GAP_MS) await addServerEvent(id, 'session.left_room', new Date(seen), { ms: now - seen })
    if (before.lease && before.lease !== tab) await addServerEvent(id, 'session.tab_takeover', new Date(now))
  }
  return s
}

/** What the room's monitor reports with each heartbeat. */
export interface MonitorBeat { sent: number }

/**
 * "Still here": ends a session whose time ran out, records a gap in contact,
 * and notices when the room stops reporting its monitoring (a heartbeat
 * without the monitor's beat, twice in a row) — once per interview.
 */
export async function heartbeat(id: string, tab: string, mon: MonitorBeat | null = null): Promise<Session> {
  const now = Date.now()
  let gap = 0
  let quiet = false
  const s = await change(id, (s) => {
    if (statusOf(s) !== 'live') return s
    if (s.lease && s.lease !== tab) throw otherTab()
    if (timeState(s, now) === 'over') return endedNow(s, 'time_up', now)
    const seen = Date.parse(s.lastSeenAt ?? s.startedAt)
    if (Number.isFinite(seen) && now - seen > HEARTBEAT_MS * 2 + 10_000) gap = now - seen
    const integrity = { ...s.integrity }
    if (mon) integrity.noMonitor = 0
    else {
      integrity.noMonitor = (integrity.noMonitor ?? 0) + 1
      if (integrity.noMonitor >= 2 && !integrity.telemetryFlagged) {
        integrity.telemetryFlagged = true
        quiet = true
      }
    }
    return { ...s, lastSeenAt: new Date(now).toISOString(), integrity }
  })
  if (gap) await addServerEvent(id, 'network.heartbeat_gap', new Date(now - gap), { ms: gap })
  if (quiet) await addServerEvent(id, 'session.telemetry_stopped', new Date(now))
  if (statusOf(s) !== 'live') closeLive(id)
  return s
}

/** The session with any old pause closed (pausing is no longer possible; old sessions may have one open). */
const unpaused = (s: Session, now: number): Session => (s.pausedAt ? { ...s, startedAt: resumedStart(s, now), pausedAt: undefined } : s)

const endedNow = (s: Session, reason: EndReason, now = Date.now()): Session => ({
  ...unpaused(s, now), status: 'ended', endReason: reason, done: true, endedAt: s.endedAt ?? new Date(now).toISOString(), lastSeenAt: new Date(now).toISOString(),
})

/**
 * End an interview in progress without asking for the debrief (from the
 * "interview in progress" notice, in any tab). The debrief can be asked for
 * afterwards. A set-up that never started is closed as abandoned.
 */
export async function endSession(id: string): Promise<Session> {
  if (inFlight.has(lockKey(id))) throw new HttpError(409, 'The interviewer is still answering. Try again in a moment.', 'busy')
  const s = await change(id, (s) => {
    const st = statusOf(s)
    if (st === 'live') return endedNow(s, 'user_ended')
    if (st === 'ready') return { ...s, status: 'abandoned', endReason: 'abandoned', endedAt: new Date().toISOString() }
    return s
  })
  closeLive(id)
  return s
}

function closeLive(id: string): void {
  void import('@/lib/llm/cli-session').then(({ close }) => close(`interview:${id}`)).catch(() => {})
}

// One turn at a time per interview: a double-click or a second tab must not
// interleave two answers into the same conversation.
const g = globalThis as unknown as { __interviewTurns?: Set<string> }
const inFlight = (g.__interviewTurns ??= new Set<string>())
const lockKey = (id: string) => `${maybeUserId() ?? 0}:${id}`

// ---------- turns ----------

const interviewerMessage = (t: Turn, kind: Session['kind']): Message => ({
  role: 'interviewer',
  text: t.message,
  at: new Date().toISOString(),
  ...(t.show ? { show: t.show } : {}),
  ...(t.editor !== 'unchanged' ? { editor: t.editor } : {}),
  ...(t.stage && STAGES[kind].some((x) => x.id === t.stage) ? { stage: t.stage } : {}),
})

/** What the candidate sends: spoken or typed text, code from the editor, its output, and how it sounded. */
export interface Answer {
  text: string
  hint: boolean
  code?: string
  /** What running the code printed, when they ran it. */
  run?: string
  voice?: VoiceStats
  /** The room's clock ran out: whatever was said is the last answer; close the interview. */
  final?: boolean
  /** A snapshot of their shared screen, for the interviewer to look at (not stored). */
  screen?: ScreenShot
}

export interface TurnMeta {
  /** The tab sending it (must hold the lease once the interview is live). */
  tab: string
  /** This answer's id: sending it again returns the saved reply. */
  turnId: string
}

/** One streamed event: a spoken sentence as soon as it's ready. */
export type TurnEvent = { say: string }

/**
 * The candidate answers (or nothing yet: the opening) and the interviewer
 * replies, streamed. Yields spoken sentences as they arrive; returns the
 * saved session. The answer is only kept if the reply completes, so a failed
 * turn can simply be sent again (with the same turn id).
 */
export async function* streamTurn(id: string, a: Answer | null, meta: TurnMeta): AsyncGenerator<TurnEvent, Session> {
  const s = await getSession(id)
  const st = statusOf(s)
  const now = Date.now()
  // A retry of a turn that already went through: hand back what was saved.
  if (a && meta.turnId && s.lastTurn === meta.turnId) return s
  if (!a) {
    if (s.messages.length) throw new HttpError(409, 'The interview has already started.', 'started')
    if (st !== 'ready' && st !== 'live') throw new HttpError(409, 'This interview has ended.', 'ended')
  } else {
    if (st === 'ready') throw new HttpError(409, 'Join the interview first.', 'not_started')
    if (st !== 'live') throw new HttpError(409, st === 'ended' && s.endReason === 'time_up' ? 'Time’s up. Your answers are saved: get your debrief.' : 'This interview has ended.', st === 'ended' && s.endReason === 'time_up' ? 'time_up' : 'ended')
  }
  if (st === 'live' && s.lease && s.lease !== meta.tab) throw otherTab()
  if (a && s.pausedAt && pausedMs(s, now) < MAX_PAUSE_MS) throw new HttpError(409, 'The interview is paused. Resume to carry on.', 'paused')
  const time = timeState(s, now)
  if (a && time === 'over') {
    await change(id, (cur) => (statusOf(cur) === 'live' ? endedNow(cur, 'time_up', now) : cur))
    closeLive(id)
    throw new HttpError(409, 'Time’s up. Your answers are saved: get your debrief.', 'time_up')
  }
  const closing = Boolean(a && (a.final || time === 'closing'))

  const draft: Session = { ...s, messages: [...s.messages] }
  if (a) {
    const answer = answerText(a)
    if (!a.hint && !answer && !a.final) throw new HttpError(400, 'Say or write an answer first.', 'empty')
    if (a.hint || answer) {
      draft.messages.push({
        role: 'candidate', text: a.hint ? '' : answer, at: new Date(now).toISOString(),
        ...(a.hint ? { hint: true } : {}), ...(a.voice && !a.hint ? { voice: a.voice } : {}), ...(a.screen && !a.hint ? { screen: true } : {}),
      })
    }
  }

  const key = lockKey(id)
  if (inFlight.has(key)) throw new HttpError(409, 'The interviewer is still answering your last message.', 'busy')
  inFlight.add(key)
  try {
    return yield* runTurn(s, draft, closing, a ? meta.turnId : '', a && !a.hint ? a.screen : undefined)
  } finally {
    inFlight.delete(key)
  }
}

async function* runTurn(s: Session, draft: Session, closing: boolean, turnId: string, screen?: ScreenShot): AsyncGenerator<TurnEvent, Session> {
  const now = new Date()
  const reader = new TurnReader()
  try {
    const stream = streamText({
      purpose: 'interview.turn',
      system: interviewerSystem(draft),
      prompt: interviewerPrompt(draft, now, closing),
      schema: {},
      live: { key: `interview:${s.id}`, history: draft.messages.length, next: nextTurnPrompt(draft, now, closing) },
      ...(screen ? { image: screen } : {}),
    })
    for await (const chunk of stream) for (const say of reader.feed(chunk)) yield { say }
  } catch (e) {
    throw asHttp(e)
  }
  let turn: Turn
  try {
    turn = reader.finish()
  } catch {
    throw new HttpError(503, 'The interviewer didn’t answer. Please try again.', 'no_reply')
  }
  const answers = draft.messages.filter((m) => m.role === 'candidate').length
  const reply = interviewerMessage(closing ? { ...turn, stage: 'wrap' } : turn, s.kind)
  const done = closing || turn.done || answers >= MAX_TURNS
  // Save onto the current row: the clock, lease and presence may have changed while this streamed.
  const saved = await change(s.id, (cur) => {
    const next: Session = {
      ...cur,
      messages: [...draft.messages, reply],
      lastSeenAt: new Date().toISOString(),
      ...(turnId ? { lastTurn: turnId } : {}),
    }
    return done && statusOf(cur) === 'live' ? endedNow(next, closing ? 'time_up' : 'completed') : next
  })
  if (done) closeLive(s.id)
  return saved
}

/** The same turn without streaming (scripts and the chat API). */
export async function reply(id: string, a: Answer, meta: TurnMeta): Promise<Session> {
  const gen = streamTurn(id, a, meta)
  for (;;) {
    const r = await gen.next()
    if (r.done) return r.value
  }
}

// ---------- the debrief ----------

/**
 * Ask for the debrief: ends a live interview, then queues the writing (once).
 * Returns at once with status "scoring"; the page checks back.
 */
export async function requestDebrief(id: string, tab: string): Promise<Session> {
  if (inFlight.has(lockKey(id))) throw new HttpError(409, 'The interviewer is still answering. Try again in a moment.', 'busy')
  const s = await change(id, (s) => {
    let cur = s
    if (statusOf(cur) === 'live') {
      if (cur.lease && cur.lease !== tab) throw otherTab()
      cur = endedNow(cur, 'user_ended')
    }
    const st = statusOf(cur)
    if (st === 'scoring' || st === 'completed') return cur
    if (!cur.messages.some((m) => m.role === 'candidate' && !m.hint)) {
      throw new HttpError(400, 'Answer at least one question before asking for feedback.', 'no_answers')
    }
    if (!['ended', 'expired', 'failed'].includes(st)) throw new HttpError(409, 'This interview can’t be scored.', 'bad_state')
    return { ...cur, status: 'scoring', error: undefined, scoringAt: new Date().toISOString() }
  })
  closeLive(id)
  if (statusOf(s) === 'scoring') await enqueue('interview.debrief', { id }, { dedupeKey: `debrief:${id}`, maxAttempts: 1 })
  return s
}

/**
 * A debrief still "scoring" after SCORING_TIMEOUT_MS has failed (the worker
 * may be down or the AI call hung): mark it so it can be tried again.
 */
export async function expireStuckScoring(s: Session): Promise<Session> {
  if (!scoringStuck(s, Date.now())) return s
  return change(s.id, (cur) =>
    scoringStuck(cur, Date.now()) ? { ...cur, status: 'failed', error: 'The debrief took too long to write. Try again in a moment.' } : cur,
  )
}

/** Worker: write the debrief for an interview that's scoring. */
export async function writeDebrief(id: string): Promise<Session> {
  const s = await getSession(id)
  if (statusOf(s) !== 'scoring') return s
  try {
    const r = await generateJson(
      { purpose: 'interview.feedback', system: feedbackSystem(s), prompt: feedbackPrompt(s, new Date()), schema: feedbackSchema(s.kind) },
      (raw) => validateFeedback(raw, s.kind),
      { allowCache: false },
    )
    // Only the owner can get here (customers never get manual mode).
    if (r.kind === 'manual') throw new Error(`The debrief needs live AI, but: ${r.reason} Check Settings → AI.`)
    const feedback = r.data
    return change(id, (cur) => ({ ...cur, feedback, status: 'completed', error: undefined, done: true, endedAt: cur.endedAt ?? new Date().toISOString() }))
  } catch (e) {
    const msg = (asHttp(e) as Error).message || 'The debrief couldn’t be written.'
    await change(id, (cur) => ({ ...cur, status: 'failed', error: msg.slice(0, 300) }))
    throw e
  }
}

// ---------- housekeeping ----------

/**
 * Worker maintenance, for every user: expire live interviews nobody has been
 * in since long after their deadline, and abandon set-ups never started.
 * Returns how many changed.
 */
export async function sweepInterviews(now = Date.now()): Promise<number> {
  const rows = await sql.all("SELECT * FROM interview_sessions WHERE status IN ('ready', 'live', 'scoring')")
  let n = 0
  for (const r of rows) {
    const s = fromRow(r)
    if (s && scoringStuck(s, now)) {
      await writeRow({ ...s, status: 'failed', error: 'The debrief took too long to write. Try again in a moment.' }, Number(r.user_id))
      n++
      continue
    }
    const to = s ? sweepTo(s, now) : null
    if (!s || !to) continue
    const next: Session = { ...s, status: to.status, endReason: to.reason, endedAt: s.endedAt ?? new Date(now).toISOString() }
    await writeRow(next, Number(r.user_id))
    n++
  }
  return n
}
