/**
 * Shorthand for writing topics: the same Block, QuizItem and Problem data as
 * lib/learn/types, with less typing. Every helper returns plain data.
 */
import type { Block, JavaType, Param, Problem, QuizItem } from '@/lib/learn/types'

export const p = (text: string): Block => ({ t: 'p', text })
export const h = (text: string): Block => ({ t: 'h', text })
export const ul = (items: string[], title?: string): Block => ({ t: 'list', items, title })
export const ol = (items: string[], title?: string): Block => ({ t: 'list', items, title, ordered: true })
export const table = (head: string[], rows: string[][], caption?: string): Block => ({ t: 'table', head, rows, caption })
export const key = (title: string, text: string): Block => ({ t: 'tip', tone: 'key', title, text })
export const tip = (title: string, text: string): Block => ({ t: 'tip', tone: 'tip', title, text })
export const warn = (title: string, text: string): Block => ({ t: 'tip', tone: 'warn', title, text })
export const trace = (head: string[], rows: string[][], caption?: string): Block => ({ t: 'trace', head, rows, caption })
export const viz = (name: string, input?: unknown, caption?: string): Block => ({ t: 'viz', viz: name, input, caption })

/** Java that runs in place; `expect` is checked on a real JDK by the content tests. */
export const java = (title: string, code: string, expect?: string): Block => ({ t: 'java', title, code, expect, runnable: expect !== undefined })
/** Java to read only (it needs input, or shows an error on purpose). */
export const show = (title: string, code: string, note?: string): Block => ({ t: 'java', title, code, runnable: false, note })

export const choice = (id: string, prompt: string, options: string[], answer: number, why: string, concept: string, code?: string): QuizItem =>
  ({ id, kind: 'choice', prompt, options, answer, why, concept, code })
export const multi = (id: string, prompt: string, options: string[], answers: number[], why: string, concept: string, code?: string): QuizItem =>
  ({ id, kind: 'multi', prompt, options, answers, why, concept, code })
/** Predict the output. `code` is a main body (or a whole class); the tests run it. */
export const output = (id: string, prompt: string, code: string, answer: string, why: string, concept: string): QuizItem =>
  ({ id, kind: 'output', prompt, code, answer, why, concept })
export const order = (id: string, prompt: string, items: string[], why: string, concept: string): QuizItem =>
  ({ id, kind: 'order', prompt, items, why, concept })
/** A quiz inside a step. */
export const q = (item: QuizItem): Block => ({ t: 'quiz', item })

const DEFAULT: Partial<Record<JavaType, string>> = {
  int: '0', long: '0', double: '0', boolean: 'false', char: "' '", String: '""',
  'int[]': 'new int[0]', 'long[]': 'new long[0]', 'double[]': 'new double[0]', 'char[]': 'new char[0]',
  'boolean[]': 'new boolean[0]', 'String[]': 'new String[0]', 'int[][]': 'new int[0][0]', 'char[][]': 'new char[0][0]',
  'List<Integer>': 'new ArrayList<>()', 'List<String>': 'new ArrayList<>()',
  'List<List<Integer>>': 'new ArrayList<>()', 'List<List<String>>': 'new ArrayList<>()',
  ListNode: 'null', TreeNode: 'null',
}

/** The empty Solution a learner starts from. */
export function starterFor(name: string, params: Param[], returns: JavaType | 'void'): string {
  const args = params.map((x) => `${x.type} ${x.name}`).join(', ')
  const lists = returns.startsWith('List') || params.some((x) => x.type.startsWith('List'))
  const body = returns === 'void' ? '        // Your code here' : `        // Your code here\n        return ${DEFAULT[returns]};`
  return `${lists ? 'import java.util.*;\n\n' : ''}class Solution {\n    public ${returns} ${name}(${args}) {\n${body}\n    }\n}`
}

type ProblemIn = Omit<Problem, 'starter' | 'method' | 'statement'> & {
  statement: Block[] | string
  /** `name(type name, …) -> returns` is easier to read; or give the method object. */
  sig: { name: string; params: [string, JavaType][]; returns: JavaType | 'void' }
  starter?: string
}

export function problem(x: ProblemIn): Problem {
  const params = x.sig.params.map(([name, type]) => ({ name, type }))
  const { sig, statement, starter, ...rest } = x
  return {
    ...rest,
    statement: typeof statement === 'string' ? [p(statement)] : statement,
    method: { name: sig.name, params, returns: sig.returns },
    starter: starter ?? starterFor(sig.name, params, sig.returns),
  }
}
