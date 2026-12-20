/**
 * Stored learning: topic progress, attempts and daily activity (migration 15),
 * per user. Everything is judged here, against the course in the database
 * (lib/learn/catalog.ts), so a score always means what it says: quiz and
 * assessment answers are graded here, and a problem submission sends the
 * program's output, which is checked here against tests the browser never
 * sees (lib/learn/harness.ts `judge`).
 */
import { parseJson, sql } from '@/lib/server/db'
import { HttpError } from '@/lib/server/http'
import { currentUserId } from '@/lib/server/tenant'
import { longestStreak, streakOf } from '@/lib/courses'

import { loadCourse } from './catalog'
import { judge } from './harness'
import type { Judged, RunOutput } from './harness'
import { topicsOf } from './index'
import { answerOf } from './public'
import { afterReview, badgesOf, firstReview, masteryOf, nextProblem, recommend, recurringErrors, skillsOf, isStrong, isWeak, DAILY_GOAL_MIN } from './mastery'
import type { Attempt, AttemptKind, Mastery, TopicRow } from './mastery'
import type { LearnCourse, Problem, QuizItem, StepId, Topic } from './types'
import { STEP_IDS } from './types'

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

export async function courseOr404(slug: string): Promise<LearnCourse> {
  const c = await loadCourse(slug)
  if (!c) throw new HttpError(404, 'No such course.', 'not_found')
  return c
}

export function topicOr404(c: LearnCourse, id: string): Topic {
  const t = topicsOf(c).find((r) => r.topic.id === id)?.topic
  if (!t) throw new HttpError(404, 'No such topic.', 'not_found')
  return t
}

export function problemOr404(t: Topic, id: string): Problem {
  const p = t.problems.find((x) => x.id === id)
  if (!p) throw new HttpError(404, 'No such problem.', 'not_found')
  return p
}

// ---------- solutions opened ----------

/** Record that the learner opened a solution (a problem's, or a design checklist). */
export async function markRevealed(course: string, itemId: string): Promise<void> {
  await sql.run(
    'INSERT INTO learn_reveals (user_id, course, item_id, at) VALUES (?, ?, ?, ?) ON CONFLICT (user_id, course, item_id) DO NOTHING',
    [currentUserId(), course, itemId, new Date().toISOString()],
  )
}

async function wasRevealed(course: string, itemId: string): Promise<boolean> {
  return Boolean(await sql.one('SELECT 1 AS x FROM learn_reveals WHERE user_id = ? AND course = ? AND item_id = ?', [currentUserId(), course, itemId]))
}

// ---------- reading ----------

export async function rowsOf(course: string): Promise<TopicRow[]> {
  const rows = await sql.all('SELECT * FROM learn_progress WHERE user_id = ? AND course = ?', [currentUserId(), course])
  return rows.map((r) => ({
    topicId: String(r.topic_id),
    steps: (parseJson<string[]>(r.steps) ?? []).filter((s): s is StepId => (STEP_IDS as readonly string[]).includes(s)),
    quizBest: r.quiz_best == null ? null : Number(r.quiz_best),
    masteredAt: (r.mastered_at as string) ?? null,
    reviewStep: Number(r.review_step ?? 0),
    nextReviewAt: (r.next_review_at as string) ?? null,
    lastSeenAt: (r.last_seen_at as string) ?? null,
  }))
}

export async function attemptsOf(course: string, limit = 2000): Promise<Attempt[]> {
  const rows = await sql.all('SELECT * FROM learn_attempts WHERE user_id = ? AND course = ? ORDER BY at DESC LIMIT ?', [currentUserId(), course, limit])
  return rows.map((r) => ({
    topicId: String(r.topic_id), kind: String(r.kind) as AttemptKind, itemId: String(r.item_id), ok: Number(r.ok) === 1,
    score: r.score == null ? null : Number(r.score), verdict: (r.verdict as string) ?? null, errorKind: (r.error_kind as string) ?? null,
    hints: Number(r.hints ?? 0), revealed: Number(r.revealed ?? 0) === 1, concepts: parseJson<string[]>(r.concepts) ?? [],
    difficulty: (r.difficulty as Attempt['difficulty']) ?? null, at: String(r.at),
  }))
}

async function activityOf(course: string): Promise<Record<string, { ms: number; items: number }>> {
  const rows = await sql.all('SELECT day, active_ms, items FROM learn_activity WHERE user_id = ? AND course = ?', [currentUserId(), course])
  return Object.fromEntries(rows.map((r) => [String(r.day), { ms: Number(r.active_ms), items: Number(r.items) }]))
}

// ---------- writing ----------

async function upsertRow(course: string, topicId: string, edit: (r: TopicRow) => TopicRow): Promise<TopicRow> {
  const cur = (await rowsOf(course)).find((r) => r.topicId === topicId) ?? { topicId, steps: [], quizBest: null, masteredAt: null, reviewStep: 0, nextReviewAt: null, lastSeenAt: null }
  const next = edit(cur)
  await sql.run(
    `INSERT INTO learn_progress (user_id, course, topic_id, steps, quiz_best, mastered_at, review_step, next_review_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, course, topic_id) DO UPDATE SET steps = EXCLUDED.steps, quiz_best = EXCLUDED.quiz_best, mastered_at = EXCLUDED.mastered_at,
       review_step = EXCLUDED.review_step, next_review_at = EXCLUDED.next_review_at, last_seen_at = EXCLUDED.last_seen_at`,
    [currentUserId(), course, topicId, JSON.stringify(next.steps), next.quizBest, next.masteredAt, next.reviewStep, next.nextReviewAt, next.lastSeenAt],
  )
  return next
}

async function addAttempt(course: string, a: Omit<Attempt, 'at'>): Promise<void> {
  await sql.run(
    `INSERT INTO learn_attempts (user_id, course, topic_id, kind, item_id, ok, score, verdict, error_kind, hints, revealed, concepts, difficulty, at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [currentUserId(), course, a.topicId, a.kind, a.itemId, a.ok ? 1 : 0, a.score ?? null, a.verdict ?? null, a.errorKind ?? null, a.hints, a.revealed ? 1 : 0, JSON.stringify(a.concepts), a.difficulty ?? null, new Date().toISOString()],
  )
}

async function bumpActivity(course: string, day: string, ms: number, items: number): Promise<void> {
  if (!DAY_RE.test(day)) return
  await sql.run(
    `INSERT INTO learn_activity (user_id, course, day, active_ms, items) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (user_id, course, day) DO UPDATE SET active_ms = learn_activity.active_ms + EXCLUDED.active_ms, items = learn_activity.items + EXCLUDED.items`,
    [currentUserId(), course, day, Math.max(0, Math.round(ms)), items],
  )
}

/** After any change: a topic whose evidence is complete becomes mastered, with its first review scheduled. */
async function settle(c: LearnCourse, t: Topic): Promise<Mastery> {
  const rows = await rowsOf(c.slug)
  const attempts = await attemptsOf(c.slug)
  const row = rows.find((r) => r.topicId === t.id)
  const m = masteryOf(t, row, attempts)
  if (m.mastered && !row?.masteredAt) {
    const now = Date.now()
    await upsertRow(c.slug, t.id, (r) => ({ ...r, masteredAt: new Date(now).toISOString(), reviewStep: 0, nextReviewAt: firstReview(now) }))
  }
  return masteryOf(t, (await rowsOf(c.slug)).find((r) => r.topicId === t.id), attempts)
}

// ---------- grading ----------

/** Every quiz item a topic has (steps and assessment), by id. */
export function quizItemsOf(t: Topic): Map<string, QuizItem> {
  const items = [...t.assessment.quiz, ...Object.values(t.steps).flat().filter((b) => b.t === 'quiz').map((b) => (b as { item: QuizItem }).item)]
  return new Map(items.map((q) => [q.id, q]))
}

const norm = (s: string) => s.replace(/\r/g, '').split('\n').map((l) => l.trim()).join('\n').trim()

/** Is this answer right? (choice: an index; multi: indices; output: text; order: the items in order.) */
export function grade(q: QuizItem, answer: unknown): boolean {
  switch (q.kind) {
    case 'choice': return Number(answer) === q.answer
    case 'multi': {
      const got = Array.isArray(answer) ? [...new Set(answer.map(Number))].sort() : []
      return JSON.stringify(got) === JSON.stringify([...q.answers].sort())
    }
    case 'output': return typeof answer === 'string' && norm(answer) === norm(q.answer)
    case 'order': return Array.isArray(answer) && answer.length === q.items.length && answer.every((x, i) => x === q.items[i])
  }
}

// ---------- events ----------

export type LearnEvent =
  | { type: 'visit'; topic: string }
  | { type: 'step'; topic: string; step: StepId; day?: string }
  | { type: 'quiz'; topic: string; item: string; answer: unknown; day?: string }
  /** An assessment question answered: right or not, at once. Not recorded (the assessment is, when it's handed in). */
  | { type: 'check'; topic: string; item: string; answer: unknown }
  | { type: 'assessment'; topic: string; answers: Record<string, unknown>; day?: string }
  | { type: 'review'; topic: string; answers: Record<string, unknown>; day?: string }
  /** A submission: what the program printed on every test's input (see `judge`). */
  | { type: 'problem'; topic: string; problem: string; marker: string; run: RunOutput; hints: number; revealed?: boolean; day?: string }
  | { type: 'active'; ms: number; day: string }

/** Most a submission's output can be (the judge only reads the result lines). */
const MAX_STDOUT = 1_000_000

function runOf(v: unknown): RunOutput {
  const r = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>
  const errors = Array.isArray(r.compileErrors) ? r.compileErrors.slice(0, 50).map((x) => ({ line: Number((x as { line?: unknown })?.line) || 0, message: String((x as { message?: unknown })?.message ?? '').slice(0, 500) })) : undefined
  return {
    stdout: typeof r.stdout === 'string' ? r.stdout.slice(0, MAX_STDOUT) : '',
    ...(errors?.length ? { compileErrors: errors } : {}),
    ...(typeof r.crashed === 'string' ? { crashed: r.crashed.slice(0, 500) } : {}),
    ...(r.timedOut ? { timedOut: true } : {}),
    ...(r.buildFailed ? { buildFailed: true } : {}),
  }
}

export async function record(slug: string, e: LearnEvent): Promise<Record<string, unknown>> {
  const c = await courseOr404(slug)
  const day = 'day' in e && e.day && DAY_RE.test(e.day) ? e.day : new Date().toISOString().slice(0, 10)
  if (e.type === 'active') {
    await bumpActivity(c.slug, day, Math.min(Math.max(0, Number(e.ms) || 0), 5 * 60_000), 0)
    return { ok: true }
  }
  const t = topicOr404(c, e.topic)
  const now = new Date().toISOString()
  switch (e.type) {
    case 'visit':
      await upsertRow(c.slug, t.id, (r) => ({ ...r, lastSeenAt: now }))
      return { mastery: await settle(c, t) }
    case 'step': {
      if (!(STEP_IDS as readonly string[]).includes(e.step)) throw new HttpError(400, 'Unknown step.')
      let added = false
      await upsertRow(c.slug, t.id, (r) => {
        added = !r.steps.includes(e.step)
        return { ...r, steps: added ? [...r.steps, e.step] : r.steps, lastSeenAt: now }
      })
      if (added) await bumpActivity(c.slug, day, 0, 1)
      return { mastery: await settle(c, t) }
    }
    case 'quiz': {
      const q = quizItemsOf(t).get(e.item)
      if (!q) throw new HttpError(404, 'No such question.')
      const ok = grade(q, e.answer)
      await addAttempt(c.slug, { topicId: t.id, kind: 'quiz', itemId: q.id, ok, hints: 0, revealed: false, concepts: [q.concept] })
      return { ok, why: q.why, answer: answerOf(q), mastery: await settle(c, t) }
    }
    case 'check': {
      const q = t.assessment.quiz.find((x) => x.id === e.item)
      if (!q) throw new HttpError(404, 'No such question.')
      return { ok: grade(q, e.answer), why: q.why, answer: answerOf(q) }
    }
    case 'assessment':
    case 'review': {
      const items = e.type === 'assessment'
        ? t.assessment.quiz
        : t.assessment.quiz.filter((q) => Object.hasOwn(e.answers ?? {}, q.id))
      if (!items.length) throw new HttpError(400, 'Answer the questions first.')
      const results = items.map((q) => ({ id: q.id, ok: grade(q, (e.answers ?? {})[q.id]), why: q.why, answer: answerOf(q), concept: q.concept }))
      const score = results.filter((r) => r.ok).length / results.length
      for (const r of results) await addAttempt(c.slug, { topicId: t.id, kind: e.type, itemId: r.id, ok: r.ok, score, hints: 0, revealed: false, concepts: [r.concept] })
      const pass = t.assessment.pass ?? 0.8
      if (e.type === 'assessment') {
        await upsertRow(c.slug, t.id, (row) => ({ ...row, quizBest: Math.max(row.quizBest ?? 0, score), lastSeenAt: now }))
      } else {
        await upsertRow(c.slug, t.id, (row) => ({ ...row, ...afterReview(row, score >= pass, Date.now()) }))
      }
      await bumpActivity(c.slug, day, 0, 1)
      return { score, passed: score >= pass, results, mastery: await settle(c, t) }
    }
    case 'problem': {
      const p = problemOr404(t, e.problem)
      if (typeof e.marker !== 'string' || !/^@@[\w-]{6,40}@@$/.test(e.marker)) throw new HttpError(400, 'Run the tests from the page, then submit.')
      const judged = judge(p, p.tests, e.marker, runOf(e.run))
      const ok = judged.verdict === 'accepted' && judged.passed === judged.total && judged.total > 0
      const revealed = Boolean(e.revealed) || await wasRevealed(c.slug, p.id)
      await addAttempt(c.slug, {
        topicId: t.id, kind: 'problem', itemId: p.id, ok, verdict: judged.verdict,
        errorKind: judged.errorKind ? judged.errorKind.slice(0, 80) : null, score: judged.total ? judged.passed / judged.total : 0,
        hints: Math.max(0, Math.min(3, Number(e.hints) || 0)), revealed, concepts: p.concepts, difficulty: p.difficulty,
      })
      await upsertRow(c.slug, t.id, (r) => ({ ...r, lastSeenAt: now }))
      if (ok) await bumpActivity(c.slug, day, 0, 1)
      return { ok, judged: forLearner(judged, p), mastery: await settle(c, t) }
    }
  }
}

/**
 * A judged submission as the learner sees it: every case's status, and for
 * the first case that went wrong, its test (input, expected output and note),
 * so they can see what broke. Other hidden tests stay hidden.
 */
export type LearnerJudged = Judged & { failed?: { index: number; args: unknown[]; expect: unknown; note?: string } }

function forLearner(j: Judged, p: Problem): LearnerJudged {
  const bad = j.cases.find((x) => x.status === 'fail' || x.status === 'error')
  const test = bad ? p.tests[bad.index] : undefined
  return test ? { ...j, failed: { index: bad!.index, args: test.args, expect: test.expect, ...(test.note ? { note: test.note } : {}) } } : j
}

// ---------- the dashboard ----------

const pad = (n: number) => String(n).padStart(2, '0')
const localDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export async function summary(slug: string, today = localDay(new Date())) {
  const c = await courseOr404(slug)
  const [rows, attempts, activity] = await Promise.all([rowsOf(c.slug), attemptsOf(c.slug), activityOf(c.slug)])
  const row = new Map(rows.map((r) => [r.topicId, r]))
  const topics = topicsOf(c)
  const mastery = Object.fromEntries(topics.map(({ topic }) => [topic.id, masteryOf(topic, row.get(topic.id), attempts)]))
  const masteredCount = Object.values(mastery).filter((m) => m.mastered).length
  const days: Record<string, number> = Object.fromEntries(Object.entries(activity).filter(([, a]) => a.ms >= 60_000 || a.items > 0).map(([d, a]) => [d, Math.max(1, a.items)]))
  const solvedAll = new Set(attempts.filter((a) => a.kind === 'problem' && a.ok).map((a) => a.itemId))
  // Problems accepted on the first submission, per topic (attempts come newest first).
  const firstTry: Record<string, number> = {}
  const tried = new Set<string>()
  for (const a of [...attempts].reverse()) {
    if (a.kind !== 'problem' || tried.has(a.itemId)) continue
    tried.add(a.itemId)
    if (a.ok) firstTry[a.topicId] = (firstTry[a.topicId] ?? 0) + 1
  }
  const byDiff: Record<string, number> = {}
  for (const { topic } of topics) for (const p of topic.problems) if (solvedAll.has(p.id)) byDiff[p.difficulty] = (byDiff[p.difficulty] ?? 0) + 1
  const graded = attempts.filter((a) => a.kind !== 'review')
  const skills = skillsOf(attempts)
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${today}T12:00:00`)
    d.setDate(d.getDate() - (6 - i))
    const k = localDay(d)
    return { day: k, ms: activity[k]?.ms ?? 0, items: activity[k]?.items ?? 0 }
  })
  const recs = recommend(c, rows, attempts)
  const current = recs.find((r) => r.kind === 'continue' || r.kind === 'next' || r.kind === 'prerequisite')
  const currentTopic = current?.topicId ? topics.find((r) => r.topic.id === current.topicId)?.topic : undefined
  // The daily problem: the same all day, picked from topics you've started.
  const pool = topics.filter(({ topic }) => mastery[topic.id].status !== 'new').flatMap(({ topic }) => topic.problems.filter((p) => !solvedAll.has(p.id)).map((p) => ({ topic: topic.id, id: p.id, title: p.title, difficulty: p.difficulty })))
  const seed = [...today].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7)
  return {
    course: c.slug,
    topics: mastery,
    rows: Object.fromEntries(rows.map((r) => [r.topicId, { steps: r.steps, quizBest: r.quizBest, lastSeenAt: r.lastSeenAt, nextReviewAt: r.nextReviewAt }])),
    stats: {
      mastered: masteredCount,
      inProgress: Object.values(mastery).filter((m) => m.status === 'learning').length,
      written: topics.length,
      solved: solvedAll.size,
      solvedByDifficulty: byDiff,
      attempts: graded.length,
      accuracy: graded.length ? graded.filter((a) => a.ok).length / graded.length : null,
      activeMs: Object.values(activity).reduce((n, a) => n + a.ms, 0),
      todayMs: activity[today]?.ms ?? 0,
      goalMin: DAILY_GOAL_MIN,
      streak: streakOf(days, today),
      longestStreak: longestStreak(days),
      last7,
    },
    /** Days with study in this course (YYYY-MM-DD → items finished, at least 1). */
    days,
    skills: { weak: skills.filter(isWeak).slice(0, 4), strong: skills.filter(isStrong).slice(-4).reverse() },
    errors: recurringErrors(attempts).slice(0, 3),
    recommendations: recs.slice(0, 4),
    nextProblem: currentTopic ? { topic: currentTopic.id, id: nextProblem(currentTopic, attempts) } : null,
    daily: pool.length ? pool[seed % pool.length] : null,
    badges: badgesOf(attempts, masteredCount, longestStreak(days)),
    recent: rows.filter((r) => r.lastSeenAt).sort((a, b) => (a.lastSeenAt! < b.lastSeenAt! ? 1 : -1)).slice(0, 4).map((r) => r.topicId),
    solved: [...solvedAll],
    firstTry,
  }
}

export type LearnSummary = Awaited<ReturnType<typeof summary>>
