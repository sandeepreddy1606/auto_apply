/**
 * Course content is plain data: a course has modules, a module has lessons,
 * and a lesson is a list of blocks (paragraphs, lists, code, tables, tips)
 * plus optional practice problems or a design exercise. Pages render it; the
 * only thing stored per user is progress (see lib/courses/progress.ts).
 */

export type Level = 'Easy' | 'Medium' | 'Hard'

export interface Problem {
  /** Stable id used for progress, e.g. the LeetCode slug. */
  id: string
  title: string
  url: string
  level: Level
  /** One line: the trick that unlocks it. Shown after you mark it solved. */
  hint?: string
}

export type Block =
  | { t: 'p'; text: string }
  | { t: 'h'; text: string }
  | { t: 'list'; title?: string; items: string[]; ordered?: boolean }
  | { t: 'code'; lang: string; code: string; caption?: string }
  | { t: 'table'; head: string[]; rows: string[][]; caption?: string }
  | { t: 'tip'; tone?: 'tip' | 'warn' | 'key'; title?: string; text: string }

export interface Exercise {
  prompt: string
  /** What a strong answer covers, in order. */
  checklist: string[]
}

export interface Lesson {
  id: string
  title: string
  minutes: number
  summary: string
  blocks: Block[]
  practice?: Problem[]
  exercise?: Exercise
}

export interface Module {
  id: string
  title: string
  goal: string
  lessons: Lesson[]
}

export interface Resource {
  title: string
  url: string
  note: string
}

export interface Course {
  slug: string
  title: string
  short: string
  tagline: string
  description: string
  level: string
  /** Suggested pace, e.g. "8 weeks at 6–8 hours a week". */
  pace: string
  outcomes: string[]
  plan: { week: string; focus: string }[]
  modules: Module[]
  resources: Resource[]
}
