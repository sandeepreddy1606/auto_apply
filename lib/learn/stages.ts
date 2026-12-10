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
import type { StepId, Topic } from './types'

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

/** The stages this topic has (Write it needs a problem; Watch it needs an animation or a dry run). */
export function stagesOf(t: Topic): Stage[] {
  return STAGES.filter((s) => {
    if (s.id === 'write' || s.id === 'test') return t.problems.length > 0
    if (s.id === 'watch') return (t.steps.visual?.length ?? 0) + (t.steps.dryrun?.length ?? 0) > 0
    return true
  })
}

/** Which of a stage's steps this topic has content for (problems and master always count). */
export function stepsIn(t: Topic, s: Stage): StepId[] {
  return s.steps.filter((x) => x === 'problems' || x === 'master' || x === 'evaluate' || (t.steps[x]?.length ?? 0) > 0 || (x === 'java' && t.problems.length > 0))
}
