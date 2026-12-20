/**
 * The interactive courses: plain data, stored in the database (lib/learn/catalog.ts)
 * and rendered by shared components. A course has parts, a part has modules, a module has
 * topics, and every topic is taught in the same ten steps, then practised
 * with problems and closed by an assessment. Nothing here is a component:
 * a new topic, or a new course, is new data.
 *
 *   Course → Part → Module → Topic → Step (10) → Problems → Assessment
 */

export type Difficulty = 'beginner' | 'easy' | 'medium' | 'hard' | 'advanced'

/** The ten steps every topic follows (docs/DSA_JAVA_COURSE_PLAN.md §B). */
export const STEP_IDS = ['understand', 'visual', 'logic', 'java', 'dryrun', 'complexity', 'practise', 'problems', 'evaluate', 'master'] as const
export type StepId = (typeof STEP_IDS)[number]

export const STEP_LABEL: Record<StepId, string> = {
  understand: 'Understand',
  visual: 'See it',
  logic: 'How it works',
  java: 'In Java',
  dryrun: 'Dry run',
  complexity: 'Complexity',
  practise: 'Practise',
  problems: 'Problems',
  evaluate: 'Check yourself',
  master: 'Master it',
}

/** What a course's learners write: Java, Python, or designs (no code). */
export type CourseLang = 'java' | 'python' | 'design'

/** A step's name in a course of this language ("In Java", "In Python", "In practice"). */
export function stepLabel(step: StepId, lang: CourseLang = 'java'): string {
  if (step === 'java') return lang === 'python' ? 'In Python' : lang === 'design' ? 'In practice' : 'In Java'
  if (lang === 'design' && step === 'dryrun') return 'Walkthrough'
  if (lang === 'design' && step === 'complexity') return 'The numbers'
  return STEP_LABEL[step]
}

// ---------- blocks: what a step is made of ----------

export type Block =
  | { t: 'p'; text: string }
  | { t: 'h'; text: string }
  | { t: 'list'; title?: string; items: string[]; ordered?: boolean }
  | { t: 'table'; head: string[]; rows: string[][]; caption?: string }
  | { t: 'tip'; tone?: 'tip' | 'warn' | 'key'; title?: string; text: string }
  /** Java you can run (and edit) in place. `expect` is checked by the content tests. */
  | { t: 'java'; title?: string; code: string; expect?: string; runnable?: boolean; note?: string }
  /** Python you can run (and edit) in place, on Pyodide in the browser. `expect` is checked by the content tests. */
  | { t: 'python'; title?: string; code: string; expect?: string; runnable?: boolean; note?: string }
  /** An algorithm animation, driven by a tracer in lib/learn/viz. */
  | { t: 'viz'; viz: string; input?: unknown; title?: string; caption?: string }
  /** A hands-on sandbox (push and pop a stack, build a list…). */
  | { t: 'sandbox'; kind: string; title?: string; caption?: string }
  /** A quick check inside a step. */
  | { t: 'quiz'; item: QuizItem }
  /** A dry-run table: the state after each step. */
  | { t: 'trace'; caption?: string; head: string[]; rows: string[][] }
  /** A still figure from an animation: one row per comparison, showing what's left. */
  | { t: 'halving'; viz: string; input?: unknown; caption?: string }

// ---------- checks ----------

export type QuizItem =
  | { id: string; kind: 'choice'; prompt: string; code?: string; options: string[]; answer: number; why: string; concept: string }
  | { id: string; kind: 'multi'; prompt: string; code?: string; options: string[]; answers: number[]; why: string; concept: string }
  /** Predict the output of a program (typed; compared ignoring surrounding spaces). */
  | { id: string; kind: 'output'; prompt: string; code: string; answer: string; why: string; concept: string }
  /** Put the lines or steps in order. */
  | { id: string; kind: 'order'; prompt: string; items: string[]; why: string; concept: string }

// ---------- problems ----------

/**
 * The Java types a problem's method can take and return. Arguments and
 * expected values are written as JSON; the harness turns them into Java.
 */
export type JavaType =
  | 'int' | 'long' | 'double' | 'boolean' | 'char' | 'String'
  | 'int[]' | 'long[]' | 'double[]' | 'char[]' | 'boolean[]' | 'String[]' | 'int[][]' | 'char[][]'
  | 'List<Integer>' | 'List<String>' | 'List<List<Integer>>' | 'List<List<String>>'
  | 'ListNode' | 'TreeNode'

export interface Param { name: string; type: JavaType }

export interface TestCase {
  /** One JSON value per parameter. */
  args: unknown[]
  expect: unknown
  /** Shown to the learner (examples and samples); hidden tests are checked on Submit only. */
  sample?: boolean
  /** Why this case exists (an edge case, the largest input…). */
  note?: string
}

export interface Approach {
  title: string
  idea: string
  code: string
  time: string
  space: string
  /** When to prefer it, and what it costs. */
  tradeoff?: string
}

export interface Problem {
  id: string
  title: string
  difficulty: Difficulty
  /** The concepts it exercises (skills): drives weak-topic detection and recommendations. */
  concepts: string[]
  statement: Block[]
  inputFormat?: string
  outputFormat?: string
  constraints: string[]
  method: { name: string; params: Param[]; returns: JavaType | 'void' }
  /**
   * How a result is compared: exactly, as a set (any order), each inner list
   * sorted, or as numbers within 1e-6.
   */
  compare?: 'exact' | 'unordered' | 'unordered-nested' | 'float'
  /** For `void` methods that change an argument in place: which argument is the result. */
  inPlace?: number
  starter: string
  tests: TestCase[]
  /** Four steps: the concept, an approach, the strategy, then the full solution unlocks. */
  hints: [string, string, string]
  approaches: Approach[]
  expected: { time: string; space: string }
  /** Milliseconds for all tests together, on the reference solution, with room to spare. */
  timeLimitMs?: number
}

// ---------- topics, modules, the course ----------

export interface Source { title: string; url?: string; note?: string }

export interface Topic {
  id: string
  title: string
  summary: string
  /** A short headline for the reading, e.g. "Halve it, then halve it again". */
  tagline?: string
  /** Words the reading uses, defined in a line each. */
  terms?: { term: string; def: string }[]
  /** The one fact the topic start screen leads with, e.g. "20 checks" / "are enough for a million sorted items." */
  hook?: { big: string; small: string }
  minutes: number
  difficulty: Difficulty
  /** Topics to know first (soft: recommended, never locked). */
  prerequisites: string[]
  objectives: string[]
  /** Skill tags taught here. */
  concepts: string[]
  steps: Partial<Record<StepId, Block[]>>
  mistakes: string[]
  interview: { q: string; a: string }[]
  problems: Problem[]
  assessment: {
    quiz: QuizItem[]
    /** Problem ids from this topic that the assessment asks for. */
    problems: string[]
    /** Fraction of quiz answers needed (default 0.8). */
    pass?: number
  }
  takeaways: string[]
  sources: Source[]
  /** Further problems elsewhere (free, e.g. LeetCode), easiest first, each with the trick that unlocks it. */
  morePractice?: { title: string; url: string; level?: string; hint?: string }[]
  /**
   * Design courses: the exercise for the Design it stage. The learner writes a
   * design, then checks it against the checklist (what a strong answer covers).
   */
  design?: DesignExercise
}

export interface DesignExercise {
  prompt: string
  /** What a strong answer covers, in order. */
  checklist: string[]
  /** Nudges, opened one at a time. */
  hints?: string[]
  /** Fraction of the checklist to tick before it counts (default 0.7). */
  pass?: number
}

export interface LModule<T = Topic> {
  id: string
  title: string
  goal: string
  topics: T[]
  /** Topics written later: listed in the curriculum, not yet openable. */
  planned?: { id: string; title: string }[]
}

export interface Part<T = Topic> {
  id: string
  title: string
  /** What the part covers, in a line (the course page shows it). */
  summary?: string
  /** A name short enough for the module map. */
  short?: string
  modules: LModule<T>[]
}

/**
 * A course. As authored (and as stored), its topics are whole `Topic`s; the
 * learner's browser only ever gets an outline (`CourseOutline` in
 * lib/learn/public.ts), with a `TopicHead` for each topic.
 */
export interface LearnCourse<T = Topic> {
  slug: string
  /** What learners write (default java). */
  lang?: CourseLang
  title: string
  short: string
  description: string
  level: string
  parts: Part<T>[]
}
