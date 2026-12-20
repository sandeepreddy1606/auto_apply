/**
 * The five stages a learner sees inside a topic, and which of the ten
 * content steps (lib/learn/types STEP_IDS) each one covers. Finishing a
 * stage records its steps, so mastery is still judged on the same evidence.
 *
 *   Read         understand, logic, complexity, practise (and the java examples to read)
 *   Watch it run visual, dryrun
 *   Write it     java (write the first problem yourself)
 *   Test it      problems
 *   Quiz         evaluate, master (the assessment)
 */
import type { CourseLang, StepId } from './types'
import { STEP_IDS } from './types'

export type StageId = 'read' | 'watch' | 'write' | 'test' | 'quiz'

export interface Stage {
  id: StageId
  label: string
  /** The short name on topic rows in the curriculum. */
  chip: string
  steps: StepId[]
}

export const STAGES: Stage[] = [
  { id: 'read', label: 'Read', chip: 'Read', steps: ['understand', 'logic', 'complexity', 'practise'] },
  { id: 'watch', label: 'Watch it run', chip: 'Watch', steps: ['visual', 'dryrun'] },
  { id: 'write', label: 'Write it', chip: 'Code', steps: ['java'] },
  { id: 'test', label: 'Test it', chip: 'Code', steps: ['problems'] },
  { id: 'quiz', label: 'Quiz', chip: 'Quiz', steps: ['evaluate', 'master'] },
]

const STAGE_IDS = STAGES.map((s) => s.id) as string[]

/** The stage a `?step=` value points at: a stage id, or one of the ten step ids. */
export function stageFor(step: string | null | undefined): StageId | 'done' | null {
  if (!step) return null
  if (step === 'done') return 'done'
  if (STAGE_IDS.includes(step)) return step as StageId
  if (step === 'problems') return 'test'
  return STAGES.find((s) => s.steps.includes(step as StepId))?.id ?? null
}

/** What the stage and step rules need to know about a topic: which steps have content, how many problems, and whether it has a design exercise. */
export interface TopicShape {
  has: StepId[]
  problems: number
  design: boolean
}

/** A whole topic (authored or as sent to the learner), or just its shape (a topic in a course outline). */
export type Shaped =
  | { shape: TopicShape }
  | { steps: Partial<Record<StepId, readonly unknown[]>>; problems: readonly unknown[]; design?: unknown }

export function shapeOf(t: Shaped): TopicShape {
  if ('shape' in t) return t.shape
  return {
    has: STEP_IDS.filter((x) => (t.steps[x]?.length ?? 0) > 0),
    problems: t.problems.length,
    design: Boolean(t.design),
  }
}

/**
 * The stages this topic has. Write it needs a problem (or, in a design course,
 * a design exercise: then it's "Design it"); Test it needs problems; Watch it
 * needs an animation or a dry run (in a design course, "Walk through").
 */
export function stagesOf(topic: Shaped, lang: CourseLang = 'java'): Stage[] {
  const t = shapeOf(topic)
  return STAGES.filter((s) => {
    if (s.id === 'write') return t.problems > 0 || t.design
    if (s.id === 'test') return t.problems > 0
    if (s.id === 'watch') return t.has.includes('visual') || t.has.includes('dryrun')
    return true
  }).map((s) => {
    if (s.id === 'write' && t.design && !t.problems) return { ...s, label: 'Design it', chip: 'Design' }
    if (s.id === 'watch' && lang === 'design') return { ...s, label: 'Walk through', chip: 'Walk' }
    return s
  })
}

/** A stage's label in a course of this language (for lists that don't have a topic at hand). */
export function stageLabel(id: StageId, lang: CourseLang = 'java'): string {
  if (lang === 'design' && id === 'write') return 'Design it'
  if (lang === 'design' && id === 'watch') return 'Walk through'
  return STAGES.find((s) => s.id === id)!.label
}

/** Which of a stage's steps this topic has content for (problems and master always count). */
export function stepsIn(topic: Shaped, s: Stage): StepId[] {
  const t = shapeOf(topic)
  return s.steps.filter((x) => x === 'problems' || x === 'master' || x === 'evaluate' || t.has.includes(x) || (x === 'java' && (t.problems > 0 || t.design)))
}
