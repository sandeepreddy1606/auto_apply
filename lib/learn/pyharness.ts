/**
 * The judge for Python problems: the same protocol as the Java harness
 * (lib/learn/harness.ts), so `judge()` reads both. The learner writes a
 * `Solution` class with a method (like on LeetCode); the driver compiles their
 * code as solution.py (so line numbers match the editor), then for each test
 * builds the arguments, calls the method and prints the result as JSON on a
 * marked line:
 *
 *   <marker> S i            test i started
 *   <marker> R i ms json    test i returned json
 *   <marker> E i desc       test i raised (desc = "IndexError @method:line :: message")
 *   <marker> C line json    the code doesn't compile (SyntaxError and friends)
 *   <marker> D              every test ran
 *
 * The same program runs in the browser (Pyodide: CPython compiled to
 * WebAssembly) and, for the content tests, on the Python installed here.
 */
import type { RunnableProblem, RunOutput, TestInput } from './harness'
import type { JavaType, Problem, TestCase } from './types'

/** The Python type hint shown for each of the problem types. */
export function pyType(t: JavaType | 'void'): string {
  switch (t) {
    case 'void': return 'None'
    case 'int': case 'long': return 'int'
    case 'double': return 'float'
    case 'boolean': return 'bool'
    case 'char': case 'String': return 'str'
    case 'int[]': case 'long[]': case 'List<Integer>': return 'List[int]'
    case 'double[]': return 'List[float]'
    case 'boolean[]': return 'List[bool]'
    case 'char[]': case 'String[]': case 'List<String>': return 'List[str]'
    case 'int[][]': case 'List<List<Integer>>': return 'List[List[int]]'
    case 'char[][]': case 'List<List<String>>': return 'List[List[str]]'
    case 'ListNode': return 'Optional[ListNode]'
    case 'TreeNode': return 'Optional[TreeNode]'
  }
}

/** `def name(self, a: T, …) -> R` for a problem. */
export function pySignature(p: Pick<Problem, 'method'>): string {
  const m = p.method
  return `def ${m.name}(self${m.params.map((x) => `, ${x.name}: ${pyType(x.type)}`).join('')}) -> ${pyType(m.returns)}`
}

/** The starter a learner begins from. */
export function pyStarter(p: Pick<Problem, 'method'>): string {
  const uses = (t: string) => [...p.method.params.map((x) => x.type), p.method.returns].includes(t as JavaType)
  const nodes = [
    uses('ListNode') ? '# class ListNode:\n#     def __init__(self, val=0, next=None):\n#         self.val = val\n#         self.next = next\n' : '',
    uses('TreeNode') ? '# class TreeNode:\n#     def __init__(self, val=0, left=None, right=None):\n#         self.val = val\n#         self.left = left\n#         self.right = right\n' : '',
  ].filter(Boolean)
  return `${nodes.length ? `${nodes.join('\n')}\n` : ''}class Solution:\n    ${pySignature(p)}:\n        # Your code here\n        pass\n`
}

/** Imports every solution may use without writing them (as on LeetCode). */
export const PY_PRELUDE = [
  'from typing import *',
  'import collections, heapq, math, bisect, itertools, functools, string',
  'from collections import deque, defaultdict, Counter, OrderedDict',
  'from functools import lru_cache, cache, reduce',
  'from heapq import heappush, heappop, heapify, heappushpop, nlargest, nsmallest',
  'from bisect import bisect_left, bisect_right, insort',
  'from math import inf, gcd, isqrt',
].join('\n')

const DRIVER = String.raw`
import json as _j, sys as _s, time as _t, traceback as _tb
_s.setrecursionlimit(4000)

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next
    def __repr__(self):
        return 'ListNode(%r)' % (self.val,)

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
    def __repr__(self):
        return 'TreeNode(%r)' % (self.val,)

def _list(a):
    d = t = ListNode(0)
    for x in a:
        t.next = ListNode(x)
        t = t.next
    return d.next

def _tree(a):
    if not a or a[0] is None:
        return None
    root = TreeNode(a[0])
    q = [root]
    i, k = 1, 0
    while k < len(q) and i < len(a):
        n = q[k]
        k += 1
        if i < len(a) and a[i] is not None:
            n.left = TreeNode(a[i])
            q.append(n.left)
        i += 1
        if i < len(a) and a[i] is not None:
            n.right = TreeNode(a[i])
            q.append(n.right)
        i += 1
    return root

def _out(v):
    if v is None or isinstance(v, (bool, int, str)):
        return v
    if isinstance(v, float):
        return v if v == v and v not in (float('inf'), float('-inf')) else str(v)
    if isinstance(v, ListNode):
        out, n = [], 0
        while v is not None:
            out.append(_out(v.val))
            v = v.next
            n += 1
            if n > 100000:
                out.append('…cycle?')
                break
        return out
    if isinstance(v, TreeNode):
        out, q, i = [], [v], 0
        while i < len(q) and i < 200000:
            n = q[i]
            i += 1
            if n is None:
                out.append(None)
                continue
            out.append(_out(n.val))
            q.append(n.left)
            q.append(n.right)
        while out and out[-1] is None:
            out.pop()
        return out
    if isinstance(v, (list, tuple)):
        return [_out(x) for x in v]
    if isinstance(v, (set, frozenset)):
        return [_out(x) for x in v]
    if isinstance(v, dict):
        return {str(k): _out(x) for k, x in v.items()}
    return str(v)

def _arg(t, v):
    if t == 'ListNode':
        return _list(v)
    if t == 'TreeNode':
        return _tree(v)
    return v

def _where(e):
    w = ''
    for f in _tb.extract_tb(e.__traceback__):
        if f.filename == 'solution.py':
            w = ' @%s:%d' % (f.name, f.lineno)
    return w

def _main():
    ns = {'__name__': 'solution', 'ListNode': ListNode, 'TreeNode': TreeNode}
    exec(_PRELUDE, ns)
    try:
        code = compile(_SRC, 'solution.py', 'exec')
    except SyntaxError as e:
        print(_P, 'C', e.lineno or 0, _j.dumps('%s: %s' % (type(e).__name__, e.msg)), flush=True)
        return
    try:
        exec(code, ns)
    except Exception as e:
        print(_P, 'C', (_tb.extract_tb(e.__traceback__)[-1].lineno if e.__traceback__ else 0), _j.dumps('%s: %s' % (type(e).__name__, e)), flush=True)
        return
    for i, args in enumerate(_TESTS):
        print(_P, 'S', i, flush=True)
        t0 = _t.perf_counter()
        try:
            a = [_arg(t, v) for t, v in zip(_TYPES, args)]
            sol = ns['Solution']()
            r = getattr(sol, _NAME)(*a)
            out = a[_INPLACE] if _VOID else r
            v = [] if out is None and _RTYPE in ('ListNode', 'TreeNode') else _out(out)
            print(_P, 'R', i, int((_t.perf_counter() - t0) * 1000), _j.dumps(v, ensure_ascii=False, separators=(',', ':')), flush=True)
        except RecursionError as e:
            print(_P, 'E', i, 'RecursionError%s :: maximum recursion depth exceeded' % _where(e), flush=True)
        except Exception as e:
            print(_P, 'E', i, ('%s%s :: %s' % (type(e).__name__, _where(e), e)).replace('\n', ' '), flush=True)
    print(_P, 'D', flush=True)

_main()
`

/** A Python string literal holding `s` (JSON escapes are valid Python escapes). */
const pyStr = (s: string) => JSON.stringify(s)

export interface PyProgram {
  source: string
  /** Lines in the learner's code (their line numbers are kept as written). */
  userLines: number
}

/** Builds the program that runs `tests` against the learner's `code`. `marker` tags the result lines. */
export function buildPyProgram(problem: RunnableProblem, code: string, tests: readonly TestInput[], marker: string): PyProgram {
  const m = problem.method
  tests.forEach((t, i) => {
    if (t.args.length !== m.params.length) throw new Error(`${problem.id}: test ${i + 1} has ${t.args.length} arguments, the method takes ${m.params.length}`)
  })
  const head = [
    `_P = ${pyStr(marker)}`,
    `_SRC = ${pyStr(code)}`,
    `_PRELUDE = ${pyStr(PY_PRELUDE)}`,
    `_TESTS = _j.loads(${pyStr(JSON.stringify(tests.map((t) => t.args)))})`,
    `_TYPES = _j.loads(${pyStr(JSON.stringify(m.params.map((p) => p.type)))})`,
    `_NAME = ${pyStr(m.name)}`,
    `_VOID = ${m.returns === 'void' ? 'True' : 'False'}`,
    `_INPLACE = ${problem.inPlace ?? 0}`,
    `_RTYPE = ${pyStr(m.returns === 'void' ? m.params[problem.inPlace ?? 0]?.type ?? '' : m.returns)}`,
  ]
  const source = DRIVER.replace('def _main():', `${head.join('\n')}\n\ndef _main():`)
  return { source, userLines: code.split('\n').length }
}

/**
 * A plain script's result in the shared RunOutput shape: a SyntaxError is a
 * compile error on its line; any other uncaught error is "Name: message (line N)".
 */
export function pyRunOutput(stdout: string, traceback: string, timedOut = false, file = 'main.py'): RunOutput {
  const tb = traceback.replace(/\r\n?/g, '\n').trim()
  if (timedOut) return { stdout, timedOut: true }
  if (!tb) return { stdout }
  const lines = tb.split('\n')
  const last = lines[lines.length - 1]
  const lineNos = [...tb.matchAll(new RegExp(`File "${file.replace('.', '\\.')}", line (\\d+)`, 'g'))].map((x) => Number(x[1]))
  const line = lineNos[lineNos.length - 1] ?? 0
  if (/^(SyntaxError|IndentationError|TabError)\b/.test(last)) return { stdout, compileErrors: [{ line, message: last }] }
  return { stdout, crashed: line ? `${last} (line ${line})` : last }
}

/** Plain-words help for the errors beginners hit most in Python, keyed by name. */
export const PY_ERROR_HELP: Record<string, string> = {
  IndexError: 'An index went past the end of a list or string. Check loop bounds (range(len(a)), not range(len(a) + 1)) and any i + 1 or i - 1.',
  KeyError: 'A key that isn’t in the dict. Use d.get(k, default), `if k in d`, or a defaultdict.',
  TypeError: 'A value of the wrong type: often None where a list or number was expected, or a missing return.',
  AttributeError: 'Something has no such attribute: often None (an empty node) where an object was expected.',
  NameError: 'A name that was never defined: a typo, or a variable used before it is assigned.',
  ZeroDivisionError: 'Division or modulo by zero.',
  RecursionError: 'Recursion that never reaches its base case (or goes far too deep). Check the base case, or rewrite it with a loop.',
  ValueError: 'A value the function can’t use, like int("abc") or list.index of a missing item.',
  UnboundLocalError: 'A variable read before it is assigned in this function. For counters in nested functions, use nonlocal.',
  MemoryError: 'Too much memory: a structure grew without limit.',
}
