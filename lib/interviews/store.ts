/**
 * Server side of mock interviews. Sessions live as one JSON list per user in
 * the kv table.
 *
 * Interviewer turns stream: the reply is plain tagged text (see
 * turn-stream.ts), so the room can speak the first sentence while the rest is
 * still being written. On the Claude Code CLI one process is kept per
 * interview, so a turn costs only the new answer, not the whole transcript or
 * the CLI's start-up. The debrief is one structured `generateJson` call.
 */
import crypto from 'node:crypto'

import { getJob } from '@/lib/jobs/store'
import { generateJson, LlmError, streamText } from '@/lib/llm/provider'
import { getDefaultFacts } from '@/lib/resume/store'
import { HttpError } from '@/lib/server/http'
import { isMultiUser, maybeUserId } from '@/lib/server/tenant'
import { kvGet, kvSet } from '@/lib/tasks/queue'
import type { FactBank } from '@/lib/types'

import {
  answerText, dailyLimit, feedbackPrompt, feedbackSchema, feedbackSystem, interviewerPrompt, interviewerSystem, MAX_SESSIONS, MAX_TURNS,
  clockOnJoin, newSession, nextTurnPrompt, normalizeSessions, STAGES, startedToday, validateFeedback,
} from '@/lib/interviews'
import type { Feedback, Message, NewSessionInput, Session, SessionContext, Turn, VoiceStats } from '@/lib/interviews'

import { TurnReader } from './turn-stream'

const KEY = 'interviews.sessions'

export const loadSessions = async (): Promise<Session[]> => normalizeSessions((await kvGet<unknown>(KEY))?.value)

async function saveSession(s: Session): Promise<void> {
  const all = (await loadSessions()).filter((x) => x.id !== s.id)
  await kvSet(KEY, [s, ...all].slice(0, MAX_SESSIONS))
}

export async function getSession(id: string): Promise<Session> {
  const s = (await loadSessions()).find((x) => x.id === id)
  if (!s) throw new HttpError(404, 'No interview with this id.')
  return s
}

export async function deleteSession(id: string): Promise<void> {
  await kvSet(KEY, (await loadSessions()).filter((x) => x.id !== id))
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

async function contextFor(input: NewSessionInput): Promise<SessionContext> {
  const parts: string[] = []
  let jobTitle = ''
  if (input.useResume) {
    const facts = await getDefaultFacts().catch(() => null)
    if (facts) parts.push(`The candidate's resume:\n${resumeContext(facts)}`)
    else if (input.kind === 'resume') throw new HttpError(400, 'Add your resume first: a resume deep-dive asks about your own projects.')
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
  return { context: parts.join('\n\n'), jobTitle }
}

/** Create an interview. No AI call: the opening turn streams when the candidate joins. */
export async function createSession(input: NewSessionInput): Promise<Session> {
  const limit = dailyLimit(isMultiUser(), process.env.INTERVIEW_DAILY_LIMIT)
  if (limit > 0 && startedToday(await loadSessions(), new Date()) >= limit) {
    throw new HttpError(429, `You’ve started ${limit} practice interviews today, the daily limit. You can start more tomorrow.`)
  }
  const s = newSession(input, crypto.randomUUID(), new Date().toISOString(), await contextFor(input))
  await saveSession(s)
  return s
}

/**
 * The candidate joined (or rejoined) the call. The clock counts time in the
 * call only: it starts when they join, not when the room was set up (they may
 * have spent minutes checking their mic), and time away between leaving and
 * rejoining doesn't count.
 */
export async function beginSession(id: string): Promise<Session> {
  const s = await getSession(id)
  if (s.feedback || s.endedAt) return s
  const startedAt = clockOnJoin(s, new Date())
  if (startedAt === s.startedAt) return s
  const begun: Session = { ...s, startedAt }
  await saveSession(begun)
  return begun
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
}

/** One streamed event: a spoken sentence as soon as it's ready. */
export type TurnEvent = { say: string }

/**
 * The candidate answers (or asks for a hint, or nothing yet: the opening) and
 * the interviewer replies, streamed. Yields spoken sentences as they arrive;
 * returns the saved session. The answer is only kept if the reply completes,
 * so a failed turn can simply be sent again.
 */
export async function* streamTurn(id: string, a: Answer | null): AsyncGenerator<TurnEvent, Session> {
  const s = await getSession(id)
  if (s.feedback || s.endedAt) throw new HttpError(409, 'This interview has ended.')
  if (s.done) throw new HttpError(409, 'The interviewer has wrapped up. Ask for your feedback.')
  const draft: Session = { ...s, messages: [...s.messages] }
  if (a) {
    const answer = answerText(a)
    if (!a.hint && !answer) throw new HttpError(400, 'Say or write an answer first.')
    draft.messages.push({ role: 'candidate', text: a.hint ? '' : answer, at: new Date().toISOString(), ...(a.hint ? { hint: true } : {}), ...(a.voice && !a.hint ? { voice: a.voice } : {}) })
  } else if (s.messages.length) {
    throw new HttpError(409, 'The interview has already started.')
  }

  const key = lockKey(id)
  if (inFlight.has(key)) throw new HttpError(409, 'The interviewer is still answering your last message.')
  inFlight.add(key)
  try {
    return yield* runTurn(s, draft)
  } finally {
    inFlight.delete(key)
  }
}

async function* runTurn(s: Session, draft: Session): AsyncGenerator<TurnEvent, Session> {
  const now = new Date()
  const reader = new TurnReader()
  try {
    const stream = streamText({
      purpose: 'interview.turn',
      system: interviewerSystem(draft),
      prompt: interviewerPrompt(draft, now),
      schema: {},
      live: { key: `interview:${s.id}`, history: draft.messages.length, next: nextTurnPrompt(draft, now) },
    })
    for await (const chunk of stream) for (const say of reader.feed(chunk)) yield { say }
  } catch (e) {
    throw asHttp(e)
  }
  let turn: Turn
  try {
    turn = reader.finish()
  } catch {
    throw new HttpError(503, 'The interviewer didn’t answer. Please try again.')
  }
  const answers = draft.messages.filter((m) => m.role === 'candidate').length
  draft.messages.push(interviewerMessage(turn, s.kind))
  draft.done = turn.done || answers >= MAX_TURNS
  // The clock may have been (re)started while this turn streamed: keep that.
  draft.startedAt = (await getSession(s.id).catch(() => s)).startedAt
  await saveSession(draft)
  return draft
}

/** The same turn without streaming (the chat API and scripts). */
export async function reply(id: string, a: Answer): Promise<Session> {
  const gen = streamTurn(id, a)
  for (;;) {
    const r = await gen.next()
    if (r.done) return r.value
  }
}

/** End the interview and write the debrief. */
export async function finish(id: string): Promise<Session> {
  const s = await getSession(id)
  if (s.feedback) return s
  if (inFlight.has(lockKey(id))) throw new HttpError(409, 'The interviewer is still answering. Try again in a moment.')
  if (!s.messages.some((m) => m.role === 'candidate')) throw new HttpError(400, 'Answer at least one question before asking for feedback.')
  let feedback: Feedback
  try {
    const r = await generateJson(
      { purpose: 'interview.feedback', system: feedbackSystem(s), prompt: feedbackPrompt(s, new Date()), schema: feedbackSchema(s.kind) },
      (raw) => validateFeedback(raw, s.kind),
      { allowCache: false },
    )
    // Only the owner can get here (customers never get manual mode).
    if (r.kind === 'manual') throw new HttpError(409, `The debrief needs live AI, but: ${r.reason} Check Settings → AI.`)
    feedback = r.data
  } catch (e) {
    throw asHttp(e)
  }
  const done: Session = { ...s, feedback, done: true, endedAt: s.endedAt ?? new Date().toISOString() }
  await saveSession(done)
  const { close } = await import('@/lib/llm/cli-session')
  close(`interview:${s.id}`)
  return done
}
