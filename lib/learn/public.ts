/**
 * What a learner's browser is sent, and nothing more. The server keeps the
 * whole course (lib/learn/catalog.ts); these projections leave out what would
 * give the answers away:
 *
 *   quiz answers and explanations   graded on the server; the explanation
 *                                   comes back with the result
 *   ordering questions              sent shuffled, never in the right order
 *   hidden tests                    never sent: Submit sends test inputs only
 *                                   and the server judges the output
 *   solutions (approaches)          sent when the learner asks for them
 *   design checklists               sent when the learner has written a design
 *
 * A course outline (the course page, the Courses page) has a short head for
 * each topic, never its lessons.
 */
import { shapeOf } from './stages'
import type { TopicShape } from './stages'
import type { Block, DesignExercise, Difficulty, LearnCourse, LModule, Part, Problem, QuizItem, StepId, TestCase, Topic } from './types'

// ---------- shapes ----------

export type PublicQuizItem =
  | { id: string; kind: 'choice'; prompt: string; code?: string; options: string[]; concept: string }
  | { id: string; kind: 'multi'; prompt: string; code?: string; options: string[]; concept: string }
  | { id: string; kind: 'output'; prompt: string; code: string; concept: string }
  /** `items` arrive shuffled; the answer is the order they were written in. */
  | { id: string; kind: 'order'; prompt: string; items: string[]; concept: string }

export type PublicBlock = Exclude<Block, { t: 'quiz' }> | { t: 'quiz'; item: PublicQuizItem }

/** The right answer to a quiz item, in the same form the learner answers in. */
export type QuizAnswer = number | number[] | string | string[]

export interface PublicProblem extends Omit<Problem, 'statement' | 'tests' | 'approaches'> {
  statement: PublicBlock[]
  /** The sample tests only (shown with their expected output). */
  tests: TestCase[]
  /** How many more tests Submit runs. */
  hidden: number
  /** How many solutions there are to reveal. */
  approaches: number
}

export interface PublicDesign extends Omit<DesignExercise, 'checklist'> {
  /** The checklist itself is sent once the learner asks to check their design. */
  checklistSize: number
}

export interface PublicTopic extends Omit<Topic, 'steps' | 'problems' | 'assessment' | 'design'> {
  steps: Partial<Record<StepId, PublicBlock[]>>
  problems: PublicProblem[]
  assessment: { quiz: PublicQuizItem[]; problems: string[]; pass?: number }
  design?: PublicDesign
  shape: TopicShape
}

/** A topic in a course outline: enough for maps, lists and progress, no lessons. */
export interface TopicHead {
  id: string
  title: string
  summary: string
  minutes: number
  difficulty: Difficulty
  prerequisites: string[]
  shape: TopicShape
  problems: { id: string; title: string; difficulty: Difficulty }[]
  /** The first animation on the topic, for the still on the course page. */
  preview?: { viz: string; input?: unknown }
}

export type CourseOutline = LearnCourse<TopicHead>
export type ModuleOutline = LModule<TopicHead>
export type PartOutline = Part<TopicHead>

// ---------- projections ----------

/** A stable shuffle (by a seed), never left in the original order. */
export function shuffled<T>(items: readonly T[], seed: string): T[] {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0
    const j = h % (i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  if (out.length > 1 && out.every((x, i) => x === items[i])) [out[0], out[1]] = [out[1], out[0]]
  return out
}

export function publicQuiz(q: QuizItem): PublicQuizItem {
  const base = { id: q.id, prompt: q.prompt, concept: q.concept }
  switch (q.kind) {
    case 'choice': return { ...base, kind: 'choice', ...(q.code ? { code: q.code } : {}), options: q.options }
    case 'multi': return { ...base, kind: 'multi', ...(q.code ? { code: q.code } : {}), options: q.options }
    case 'output': return { ...base, kind: 'output', code: q.code }
    case 'order': return { ...base, kind: 'order', items: shuffled(q.items, q.id) }
  }
}

export function answerOf(q: QuizItem): QuizAnswer {
  switch (q.kind) {
    case 'choice': return q.answer
    case 'multi': return q.answers
    case 'output': return q.answer
    case 'order': return q.items
  }
}

export function publicBlocks(blocks: readonly Block[] = []): PublicBlock[] {
  return blocks.map((b) => (b.t === 'quiz' ? { t: 'quiz', item: publicQuiz(b.item) } : b))
}

export function publicProblem(p: Problem): PublicProblem {
  const { statement, tests, approaches, ...rest } = p
  const samples = tests.filter((x) => x.sample)
  return { ...rest, statement: publicBlocks(statement), tests: samples, hidden: tests.length - samples.length, approaches: approaches.length }
}

export function publicTopic(t: Topic): PublicTopic {
  const { steps, problems, assessment, design, ...rest } = t
  const out: PublicTopic = {
    ...rest,
    steps: Object.fromEntries(Object.entries(steps).map(([k, v]) => [k, publicBlocks(v)])) as PublicTopic['steps'],
    problems: problems.map(publicProblem),
    assessment: { quiz: assessment.quiz.map(publicQuiz), problems: assessment.problems, ...(assessment.pass != null ? { pass: assessment.pass } : {}) },
    shape: shapeOf(t),
  }
  if (design) {
    const { checklist, ...d } = design
    out.design = { ...d, checklistSize: checklist.length }
  }
  return out
}

export function topicHead(t: Topic): TopicHead {
  const viz = (t.steps.visual ?? []).find((b) => b.t === 'viz') as Extract<Block, { t: 'viz' }> | undefined
  return {
    id: t.id,
    title: t.title,
    summary: t.summary,
    minutes: t.minutes,
    difficulty: t.difficulty,
    prerequisites: t.prerequisites,
    shape: shapeOf(t),
    problems: t.problems.map((p) => ({ id: p.id, title: p.title, difficulty: p.difficulty })),
    ...(viz ? { preview: { viz: viz.viz, ...(viz.input !== undefined ? { input: viz.input } : {}) } } : {}),
  }
}

export function outlineOf(c: LearnCourse): CourseOutline {
  return {
    ...c,
    parts: c.parts.map((part) => ({
      ...part,
      modules: part.modules.map((m) => ({ ...m, topics: m.topics.map(topicHead) })),
    })),
  }
}
