/**
 * What a learner has actually mastered, worked out from evidence, never from
 * having opened a page. Pure functions over the stored progress and attempts
 * (lib/learn/store.ts), so every rule is tested.
 *
 *   mastered   every teaching step done, the assessment quiz passed, the
 *              assessment problems accepted, and at least two problems solved
 *              without revealing the solution
 *   review     mastered, and due again (spaced: 1, 3, 7, 21, 60 days); a
 *              failed review starts the schedule over
 *   skills     per concept, a recency-weighted accuracy over quiz answers and
 *              submissions (submissions count double). Weak below 60% after 3+
 *              attempts, strong from 85%.
 */
import { shapeOf } from './stages'
import type { Shaped } from './stages'
import type { Difficulty, LearnCourse, StepId, Topic } from './types'
import { STEP_IDS } from './types'

export interface TopicRow {
  topicId: string
  steps: StepId[]
  quizBest: number | null
  masteredAt: string | null
  reviewStep: number
  nextReviewAt: string | null
  lastSeenAt: string | null
}

export type AttemptKind = 'quiz' | 'problem' | 'assessment' | 'review'

export interface Attempt {
  topicId: string
  kind: AttemptKind
  itemId: string
  ok: boolean
  score?: number | null
  verdict?: string | null
  errorKind?: string | null
  hints: number
  revealed: boolean
  concepts: string[]
  difficulty?: Difficulty | null
  at: string
}

export type TopicStatus = 'new' | 'learning' | 'mastered' | 'review'

export const REVIEW_DAYS = [1, 3, 7, 21, 60]
const DAY = 86_400_000
const DIFF_ORDER: Difficulty[] = ['beginner', 'easy', 'medium', 'hard', 'advanced']
export const diffRank = (d: Difficulty) => DIFF_ORDER.indexOf(d)

/** The steps a topic actually has (the assessment always counts; problems when it has some). */
export function stepsOf(topic: Shaped): StepId[] {
  const t = shapeOf(topic)
  return STEP_IDS.filter((s) => (s === 'problems' ? t.problems > 0 : s === 'evaluate' || s === 'master' || t.has.includes(s)))
}

/** The teaching steps that must be finished (the problems and the assessment are judged on results). */
export const teachingSteps = (t: Shaped) => stepsOf(t).filter((s) => s !== 'problems' && s !== 'master')

export interface Mastery {
  status: TopicStatus
  stepsDone: number
  stepsTotal: number
  quizOk: boolean
  assessmentProblemsOk: boolean
  /** Problems accepted, and those accepted without revealing the solution. */
  solved: string[]
  solvedHonestly: string[]
  /** What's left, in words, for the topic page. */
  missing: string[]
  mastered: boolean
  due: boolean
}

/** Problems with at least one accepted submission (and the subset accepted before the solution was revealed). */
export function solvedProblems(attempts: Attempt[], topicId?: string) {
  const solved = new Set<string>()
  const honest = new Set<string>()
  for (const a of attempts) {
    if (a.kind !== 'problem' || !a.ok || (topicId && a.topicId !== topicId)) continue
    solved.add(a.itemId)
    if (!a.revealed) honest.add(a.itemId)
  }
  return { solved, honest }
}

export function masteryOf(t: Topic, row: TopicRow | undefined, attempts: Attempt[], now = Date.now()): Mastery {
  const mine = attempts.filter((a) => a.topicId === t.id)
  const need = teachingSteps(t)
  const done = new Set(row?.steps ?? [])
  const stepsDone = need.filter((s) => done.has(s)).length
  const pass = t.assessment.pass ?? 0.8
  const quizOk = (row?.quizBest ?? 0) >= pass
  const { solved, honest } = solvedProblems(mine)
  const assessmentProblemsOk = t.assessment.problems.every((id) => solved.has(id))
  const honestNeeded = Math.min(2, t.problems.length)
  const missing: string[] = []
  if (stepsDone < need.length) missing.push(`Finish ${need.length - stepsDone} more lesson step${need.length - stepsDone === 1 ? '' : 's'}`)
  if (honest.size < honestNeeded) missing.push(`Solve ${honestNeeded - honest.size} more problem${honestNeeded - honest.size === 1 ? '' : 's'} without revealing the solution`)
  if (!assessmentProblemsOk) missing.push('Solve the assessment problems')
  if (!quizOk) missing.push(`Score at least ${Math.round(pass * 100)}% on the assessment quiz`)
  const evidence = missing.length === 0
  const mastered = Boolean(row?.masteredAt) || evidence
  const due = mastered && Boolean(row?.nextReviewAt) && Date.parse(row!.nextReviewAt!) <= now
  const touched = stepsDone > 0 || mine.length > 0 || Boolean(row?.lastSeenAt)
  return {
    status: due ? 'review' : mastered ? 'mastered' : touched ? 'learning' : 'new',
    stepsDone, stepsTotal: need.length, quizOk, assessmentProblemsOk,
    solved: [...solved], solvedHonestly: [...honest], missing, mastered, due,
  }
}

/** When a newly mastered topic is next reviewed. */
export const firstReview = (now: number) => new Date(now + REVIEW_DAYS[0] * DAY).toISOString()

/** After a review: passed moves along the schedule; failed starts it again tomorrow. */
export function afterReview(row: Pick<TopicRow, 'reviewStep'>, passed: boolean, now: number): { reviewStep: number; nextReviewAt: string } {
  const step = passed ? Math.min(row.reviewStep + 1, REVIEW_DAYS.length - 1) : 0
  return { reviewStep: step, nextReviewAt: new Date(now + REVIEW_DAYS[passed ? step : 0] * DAY).toISOString() }
}

// ---------- skills ----------

export interface Skill { concept: string; score: number; n: number; lastAt: string }

/** Recency-weighted accuracy per concept: newest attempts count most; problems count double. */
export function skillsOf(attempts: Attempt[]): Skill[] {
  const by = new Map<string, Attempt[]>()
  for (const a of attempts) for (const c of a.concepts) by.set(c, [...(by.get(c) ?? []), a])
  const out: Skill[] = []
  for (const [concept, list] of by) {
    const newest = [...list].sort((x, y) => (x.at < y.at ? 1 : -1))
    let num = 0
    let den = 0
    newest.slice(0, 30).forEach((a, i) => {
      const w = 0.85 ** i * (a.kind === 'problem' ? 2 : 1)
      num += w * (a.ok ? 1 : 0)
      den += w
    })
    out.push({ concept, score: den ? num / den : 0, n: list.length, lastAt: newest[0].at })
  }
  return out.sort((a, b) => a.score - b.score)
}

export const isWeak = (s: Skill) => s.n >= 3 && s.score < 0.6
export const isStrong = (s: Skill) => s.n >= 3 && s.score >= 0.85

/** The runtime errors a learner keeps hitting (most frequent first, recent submissions only). */
export function recurringErrors(attempts: Attempt[], last = 40): { kind: string; count: number }[] {
  const recent = attempts.filter((a) => a.kind === 'problem').sort((x, y) => (x.at < y.at ? 1 : -1)).slice(0, last)
  const count = new Map<string, number>()
  for (const a of recent) {
    const k = a.errorKind || (a.verdict === 'wrong' ? 'wrong-answer' : a.verdict === 'time' ? 'time-limit' : '')
    if (k) count.set(k, (count.get(k) ?? 0) + 1)
  }
  return [...count].map(([kind, n]) => ({ kind, count: n })).filter((x) => x.count >= 2).sort((a, b) => b.count - a.count)
}

// ---------- what to do next ----------

export interface Recommendation {
  kind: 'review' | 'weak' | 'continue' | 'prerequisite' | 'next' | 'done'
  topicId?: string
  problemId?: string
  title: string
  reason: string
}

/**
 * The learner's next actions, most useful first: due reviews, then a weak
 * concept, then the topic in progress, then the next topic in order (or the
 * prerequisite it builds on, if that isn't mastered yet).
 */
export function recommend(course: LearnCourse, rows: TopicRow[], attempts: Attempt[], now = Date.now()): Recommendation[] {
  const topics = course.parts.flatMap((p) => p.modules.flatMap((m) => m.topics))
  const row = new Map(rows.map((r) => [r.topicId, r]))
  const m = new Map(topics.map((t) => [t.id, masteryOf(t, row.get(t.id), attempts, now)]))
  const out: Recommendation[] = []

  for (const t of topics) {
    if (m.get(t.id)!.due) out.push({ kind: 'review', topicId: t.id, title: `Review: ${t.title}`, reason: 'Due today. A short quiz keeps it fresh.' })
  }

  const weak = skillsOf(attempts).filter(isWeak)
  for (const s of weak.slice(0, 2)) {
    const t = topics.find((x) => x.concepts.includes(s.concept))
    if (!t) continue
    const easiest = [...t.problems].sort((a, b) => diffRank(a.difficulty) - diffRank(b.difficulty)).find((p) => p.concepts.includes(s.concept) && !m.get(t.id)!.solved.includes(p.id))
    out.push({
      kind: 'weak', topicId: t.id, problemId: easiest?.id,
      title: easiest ? `Practise: ${easiest.title}` : `Revisit: ${t.title}`,
      reason: `Your recent answers on “${s.concept.replace(/-/g, ' ')}” are ${Math.round(s.score * 100)}% right.`,
    })
  }

  const recent = [...rows].filter((r) => r.lastSeenAt).sort((a, b) => (a.lastSeenAt! < b.lastSeenAt! ? 1 : -1))
  const current = recent.map((r) => topics.find((t) => t.id === r.topicId)).find((t) => t && !m.get(t.id)!.mastered)
  if (current) out.push({ kind: 'continue', topicId: current.id, title: `Continue: ${current.title}`, reason: m.get(current.id)!.missing[0] ?? 'Pick up where you left off.' })

  const next = topics.find((t) => !m.get(t.id)!.mastered && t.id !== current?.id)
  if (next) {
    const unmet = next.prerequisites.map((id) => topics.find((t) => t.id === id)).find((t) => t && !m.get(t.id)!.mastered)
    if (unmet) out.push({ kind: 'prerequisite', topicId: unmet.id, title: `First: ${unmet.title}`, reason: `${next.title} builds on it.` })
    else out.push({ kind: 'next', topicId: next.id, title: m.get(next.id)!.status === 'new' ? `Start: ${next.title}` : `Next: ${next.title}`, reason: next.summary })
  }
  if (!out.length) out.push({ kind: 'done', title: 'Everything written so far is mastered', reason: 'New topics are on the way. Keep your reviews up meanwhile.' })
  // One entry per topic, best reason first.
  const seen = new Set<string>()
  return out.filter((r) => !r.topicId || (seen.has(r.topicId + r.kind) ? false : (seen.add(r.topicId + r.kind), true)))
}

/** The next problem for this learner in a topic: easier while a concept is weak, harder once it's strong. */
export function nextProblem(t: Topic, attempts: Attempt[]): string | null {
  const { solved } = solvedProblems(attempts, t.id)
  const skills = new Map(skillsOf(attempts).map((s) => [s.concept, s]))
  const level = t.concepts.map((c) => skills.get(c)).filter((s): s is Skill => Boolean(s))
  const avg = level.length ? level.reduce((n, s) => n + s.score, 0) / level.length : 0.7
  const cap = avg < 0.6 ? 1 : avg < 0.85 ? 2 : 4
  const open = [...t.problems].filter((p) => !solved.has(p.id)).sort((a, b) => diffRank(a.difficulty) - diffRank(b.difficulty))
  return (open.find((p) => diffRank(p.difficulty) <= cap) ?? open[0])?.id ?? null
}

// ---------- engagement ----------

export const DAILY_GOAL_MIN = 20

export interface Badge { id: string; title: string; detail: string }

export function badgesOf(attempts: Attempt[], masteredCount: number, longestStreak: number): Badge[] {
  const solvedNoHint = new Set(attempts.filter((a) => a.kind === 'problem' && a.ok && a.hints === 0 && !a.revealed).map((a) => a.itemId))
  const solved = new Set(attempts.filter((a) => a.kind === 'problem' && a.ok).map((a) => a.itemId))
  const hard = attempts.some((a) => a.kind === 'problem' && a.ok && (a.difficulty === 'hard' || a.difficulty === 'advanced'))
  const perfect = attempts.some((a) => a.kind === 'assessment' && (a.score ?? 0) >= 1)
  const out: Badge[] = []
  if (solved.size >= 1) out.push({ id: 'first-solve', title: 'First solve', detail: 'Your first accepted solution.' })
  if (solvedNoHint.size >= 10) out.push({ id: 'no-hints-10', title: 'Unassisted', detail: '10 problems solved without a hint.' })
  if (hard) out.push({ id: 'hard', title: 'Hard problem', detail: 'Solved a hard problem.' })
  if (masteredCount >= 1) out.push({ id: 'first-mastery', title: 'First topic mastered', detail: 'Passed a topic’s assessment.' })
  if (masteredCount >= 5) out.push({ id: 'mastery-5', title: 'Five topics mastered', detail: 'Five topics, assessed.' })
  if (perfect) out.push({ id: 'perfect', title: 'Perfect assessment', detail: 'Every assessment question right.' })
  if (longestStreak >= 7) out.push({ id: 'streak-7', title: 'A week straight', detail: 'Learned 7 days in a row.' })
  return out
}
