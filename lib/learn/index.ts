/**
 * Lookups over a course's structure. Nothing here holds course content: the
 * courses live in the database (lib/learn/catalog.ts, server only), and the
 * browser gets them through /api/learn as an outline plus one topic at a
 * time, with answers, solutions and hidden tests left out (lib/learn/public.ts).
 *
 * The helpers are generic over the topic type, so the same code walks a whole
 * course on the server and an outline in the browser.
 */
import type { LearnCourse, LModule, Part, Problem, Topic } from './types'

export * from './types'

/** The parts of a course these helpers need. */
type Tree<T> = Pick<LearnCourse<T>, 'parts'>

export interface TopicRef<T = Topic> {
  topic: T
  module: LModule<T>
  part: Part<T>
  /** Position among written topics in the course, 0-based. */
  index: number
}

/** Every written topic, in course order. */
export function topicsOf<T>(c: Tree<T>): TopicRef<T>[] {
  const out: TopicRef<T>[] = []
  for (const part of c.parts) for (const module of part.modules) for (const topic of module.topics) out.push({ topic, module, part, index: out.length })
  return out
}

export function findTopic<T extends { id: string }>(c: Tree<T>, id: string): TopicRef<T> | undefined {
  return topicsOf(c).find((r) => r.topic.id === id)
}

export interface ProblemRef { problem: Problem; topic: Topic }

export function problemsOf(c: LearnCourse): ProblemRef[] {
  return topicsOf(c).flatMap((r) => r.topic.problems.map((problem) => ({ problem, topic: r.topic })))
}

export function findProblem(c: LearnCourse, id: string): ProblemRef | undefined {
  return problemsOf(c).find((r) => r.problem.id === id)
}

/** Every topic id in the curriculum, written or planned, with its title. */
export function curriculumIds<T extends { id: string; title: string }>(c: Tree<T>): Map<string, { title: string; written: boolean; module: LModule<T> }> {
  const m = new Map<string, { title: string; written: boolean; module: LModule<T> }>()
  for (const part of c.parts) {
    for (const module of part.modules) {
      for (const t of module.topics) m.set(t.id, { title: t.title, written: true, module })
      for (const t of module.planned ?? []) if (!m.has(t.id)) m.set(t.id, { title: t.title, written: false, module })
    }
  }
  return m
}

export function courseCounts<T extends { id: string; title: string; problems: readonly unknown[] }>(c: Tree<T>) {
  const ids = curriculumIds(c)
  const written = topicsOf(c)
  return {
    modules: c.parts.reduce((n, p) => n + p.modules.length, 0),
    topics: ids.size,
    written: written.length,
    problems: written.reduce((n, r) => n + r.topic.problems.length, 0),
  }
}
