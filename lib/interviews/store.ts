/**
 * Server side of mock interviews: sessions live as one JSON list in the kv
 * table, and every interviewer turn or debrief is one `generateJson` call (so
 * it runs on Claude Code, is logged, and counts toward the daily AI cap).
 */
import crypto from 'node:crypto'

import { generateJson, LlmError } from '@/lib/llm/provider'
import { HttpError } from '@/lib/server/http'
import { kvGet, kvSet } from '@/lib/tasks/queue'

import {
  feedbackPrompt, feedbackSchema, feedbackSystem, interviewerPrompt, interviewerSystem, MAX_REPLY, MAX_SESSIONS, MAX_TURNS,
  newSession, normalizeSessions, TURN_SCHEMA, validateFeedback, validateTurn,
} from '@/lib/interviews'
import type { Feedback, NewSessionInput, Session } from '@/lib/interviews'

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

/** Run one AI call, turning "manual mode / cap reached" and CLI errors into clear HTTP errors. */
async function ask<T>(purpose: string, system: string, prompt: string, schema: object, validate: (raw: unknown) => T): Promise<T> {
  try {
    const r = await generateJson({ purpose, system, prompt, schema }, validate, { allowCache: false })
    if (r.kind === 'manual') {
      throw new HttpError(409, `The interviewer needs live AI to answer, but: ${r.reason} Check Settings → AI.`)
    }
    return r.data
  } catch (e) {
    if (e instanceof LlmError) throw new HttpError(503, `The interviewer could not answer: ${e.message}`)
    throw e
  }
}

const interviewerTurn = (s: Session) =>
  ask('interview.turn', interviewerSystem(s), interviewerPrompt(s, new Date()), TURN_SCHEMA, validateTurn)

/** Start a session: the interviewer opens with the first question. Nothing is saved if that fails. */
export async function startSession(input: NewSessionInput): Promise<Session> {
  const s = newSession(input, crypto.randomUUID(), new Date().toISOString())
  const turn = await interviewerTurn(s)
  s.messages.push({ role: 'interviewer', text: turn.message, at: new Date().toISOString() })
  s.done = turn.done
  await saveSession(s)
  return s
}

/**
 * The candidate answers (or asks for a hint) and the interviewer replies. The
 * answer is only kept if the interviewer's reply comes back, so a failed call
 * can simply be sent again.
 */
export async function reply(id: string, text: string, hint: boolean): Promise<Session> {
  const s = await getSession(id)
  if (s.feedback || s.endedAt) throw new HttpError(409, 'This interview has ended.')
  if (s.done) throw new HttpError(409, 'The interviewer has wrapped up. Ask for your feedback.')
  const answer = text.trim().slice(0, MAX_REPLY)
  if (!hint && !answer) throw new HttpError(400, 'Write an answer first.')
  const now = new Date().toISOString()
  const draft: Session = { ...s, messages: [...s.messages, { role: 'candidate', text: hint ? '' : answer, at: now, ...(hint ? { hint: true } : {}) }] }
  const turn = await interviewerTurn(draft)
  const turns = draft.messages.filter((m) => m.role === 'candidate').length
  draft.messages.push({ role: 'interviewer', text: turn.message, at: new Date().toISOString() })
  draft.done = turn.done || turns >= MAX_TURNS
  await saveSession(draft)
  return draft
}

/** End the interview and write the debrief. */
export async function finish(id: string): Promise<Session> {
  const s = await getSession(id)
  if (s.feedback) return s
  if (!s.messages.some((m) => m.role === 'candidate')) throw new HttpError(400, 'Answer at least one question before asking for feedback.')
  const feedback: Feedback = await ask('interview.feedback', feedbackSystem(s), feedbackPrompt(s, new Date()), feedbackSchema(s.kind), (raw) => validateFeedback(raw, s.kind))
  const done: Session = { ...s, feedback, done: true, endedAt: s.endedAt ?? new Date().toISOString() }
  await saveSession(done)
  return done
}
