/**
 * The interactive courses and lookups over them. Content lives in
 * content/<course>/ as data; this file only finds things in it.
 */
import { DSA_JAVA } from '@/content/dsa-java/course'

import type { LearnCourse, LModule, Part, Problem, Topic } from './types'

export * from './types'

export const LEARN_COURSES: LearnCourse[] = [DSA_JAVA]

export function findLearnCourse(slug: string): LearnCourse | undefined {
  return LEARN_COURSES.find((c) => c.slug === slug)
}

export interface TopicRef {
  topic: Topic
  module: LModule
  part: Part
  /** Position among written topics in the course, 0-based. */
  index: number
}

/** Every written topic, in course order. */
export function topicsOf(c: LearnCourse): TopicRef[] {
  const out: TopicRef[] = []
  for (const part of c.parts) for (const module of part.modules) for (const topic of module.topics) out.push({ topic, module, part, index: out.length })
  return out
}

export function findTopic(c: LearnCourse, id: string): TopicRef | undefined {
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
export function curriculumIds(c: LearnCourse): Map<string, { title: string; written: boolean; module: LModule }> {
  const m = new Map<string, { title: string; written: boolean; module: LModule }>()
  for (const part of c.parts) {
    for (const module of part.modules) {
      for (const t of module.topics) m.set(t.id, { title: t.title, written: true, module })
      for (const t of module.planned ?? []) if (!m.has(t.id)) m.set(t.id, { title: t.title, written: false, module })
    }
  }
  return m
}

export function courseCounts(c: LearnCourse) {
  const ids = curriculumIds(c)
  const written = topicsOf(c)
  return {
    modules: c.parts.reduce((n, p) => n + p.modules.length, 0),
    topics: ids.size,
    written: written.length,
    problems: written.reduce((n, r) => n + r.topic.problems.length, 0),
  }
}
