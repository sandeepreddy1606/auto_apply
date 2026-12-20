/**
 * Shorthand for writing the Python course: the same text and quiz helpers as
 * the Java course, plus Python code blocks and Python problems.
 */
import { pyStarter } from '@/lib/learn/pyharness'
import type { Block, JavaType, Problem } from '@/lib/learn/types'

export { choice, h, key, multi, ol, order, output, p, q, table, tip, trace, ul, viz, warn } from '../dsa-java/kit'

/** Python that runs in place; `expect` is checked on a real Python by the content tests. */
export const py = (title: string, code: string, expect?: string): Block => ({ t: 'python', title, code, expect, runnable: expect !== undefined })
/** Python to read only (it needs input, or shows an error on purpose). */
export const pyShow = (title: string, code: string, note?: string): Block => ({ t: 'python', title, code, runnable: false, note })

/** A free LeetCode problem to practise after the topic, with the trick that unlocks it. */
export const lc = (slug: string, title: string, level: 'Easy' | 'Medium' | 'Hard', hint?: string) => ({ title, url: `https://leetcode.com/problems/${slug}/`, level, hint })

type ProblemIn = Omit<Problem, 'starter' | 'method' | 'statement'> & {
  statement: Block[] | string
  /** Argument types use the shared names (int[] is a list of ints in Python). */
  sig: { name: string; params: [string, JavaType][]; returns: JavaType | 'void' }
  starter?: string
}

export function problem(x: ProblemIn): Problem {
  const params = x.sig.params.map(([name, type]) => ({ name, type }))
  const { sig, statement, starter, ...rest } = x
  const method = { name: sig.name, params, returns: sig.returns }
  return {
    ...rest,
    statement: typeof statement === 'string' ? [{ t: 'p', text: statement }] : statement,
    method,
    starter: starter ?? pyStarter({ method }),
  }
}
