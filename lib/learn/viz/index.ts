/**
 * Algorithm visualisations as data. A tracer runs the algorithm on the
 * learner's input and records every step: the state to draw, the line of the
 * shown Java that is running, a sentence saying what happens, and counters
 * (comparisons, swaps). A player (components/learn/viz) draws the steps.
 *
 * The Java shown beside each animation is real: the content tests compile it
 * on a JDK and check it ends in the same state as the tracer.
 *
 * Lines are marked in the Java with `//@name` comments (stripped for display)
 * so steps can point at them without counting lines by hand.
 */

export type Mark = 'compare' | 'swap' | 'sorted' | 'found' | 'out' | 'pivot' | 'active' | 'min' | 'write'

export interface ArrayState {
  kind: 'array'
  values: number[]
  marks?: Record<number, Mark>
  pointers?: { name: string; index: number }[]
  /** The part of the array still in play (inclusive). */
  range?: [number, number]
  /** A second row: the merge buffer, counting array, or bucket. */
  aux?: { label: string; values: (number | null)[]; marks?: Record<number, Mark>; pointers?: { name: string; index: number }[] }
}

export interface CallFrame { id: number; label: string; parent: number | null; state: 'active' | 'waiting' | 'done'; result?: string; depth: number }

export interface CallsState {
  kind: 'calls'
  /** Every call made so far, as a tree. */
  frames: CallFrame[]
  /** The call stack, bottom first (ids). */
  stack: number[]
  /** Memo table, when there is one. */
  memo?: Record<string, string>
}

export type VizState = ArrayState | CallsState

export interface VizStep {
  state: VizState
  /** The running line (1-based) of the shown Java. */
  line: number
  text: string
  counters?: Record<string, number>
}

export type InputKind = 'array' | 'array-target' | 'number'

export interface Tracer {
  id: string
  title: string
  /** Java with //@marks; see javaOf() and lineOf(). */
  java: string
  /** The method the Java defines, and how to call it for the cross-check. */
  input: InputKind
  defaults: { array?: number[]; target?: number; n?: number }
  limits: { maxLength?: number; maxValue?: number; minValue?: number; maxN?: number }
  trace: (input: { array?: number[]; target?: number; n?: number }) => VizStep[]
  /** A Java main for the cross-check: prints the final state the tracer must also reach. */
  check: (input: { array?: number[]; target?: number; n?: number }) => { main: string; expect: string }
}

const MARK = /\s*\/\/@([a-z0-9-]+)\s*$/

/** The Java to display (marks removed). */
export function javaOf(java: string): string {
  return java.split('\n').map((l) => l.replace(MARK, '')).join('\n').replace(/^\n+|\n+$/g, '')
}

/** The line numbers of each mark, for the steps to point at. */
export function linesOf(java: string): Record<string, number> {
  const out: Record<string, number> = {}
  java.replace(/^\n+/, '').split('\n').forEach((l, i) => {
    const m = MARK.exec(l)
    if (m) out[m[1]] = i + 1
  })
  return out
}
