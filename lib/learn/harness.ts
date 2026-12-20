/**
 * The judge for coding problems. The learner writes a `Solution` class (like
 * on LeetCode); the harness appends a `Main` that, for each test, builds the
 * arguments as Java values, calls the method, and prints the result as JSON
 * on a marked line. Then `judge()` reads those lines and gives the verdict.
 *
 * The same program runs on both runners:
 *   browser   TeaVM (javac + WebAssembly in a worker). A few runtime errors
 *             there are WebAssembly traps that stop the program instead of
 *             Java exceptions: they're translated to the Java names, and the
 *             test that was running is known from the last marked line.
 *   jdk       a real JDK (the local runner, or the sandbox server).
 *
 * And the content tests run every reference solution through it on a real
 * JDK, so every problem's tests are known to be right.
 */
import type { JavaType, Problem, TestCase } from './types'

export type Runner = 'browser' | 'jdk'

/** What building a test program needs from a problem: its id, method, and which argument an in-place method changes. */
export type RunnableProblem = Pick<Problem, 'id' | 'method' | 'inPlace'>
/** A test's input. Running it doesn't need the expected output, and on Submit the browser doesn't have it. */
export type TestInput = Pick<TestCase, 'args'>

// ---------- Java literals from JSON ----------

const jstr = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')}"`
const jchar = (s: string) => {
  const c = String(s)[0] ?? '\0'
  if (c === "'") return "'\\''"
  if (c === '\\') return "'\\\\'"
  if (c === '\n') return "'\\n'"
  if (c === '\t') return "'\\t'"
  return `'${c}'`
}
const num = (v: unknown) => {
  const n = Number(v)
  if (!Number.isFinite(n)) throw new Error(`not a number: ${String(v)}`)
  return n
}
const intLit = (v: unknown) => {
  const n = num(v)
  if (!Number.isInteger(n)) throw new Error(`not an integer: ${String(v)}`)
  // Integer.MIN_VALUE can't be written as a positive literal negated.
  return n === -2147483648 ? '(-2147483647 - 1)' : String(n)
}
const longLit = (v: unknown) => `${String(BigInt(typeof v === 'string' ? v : Math.trunc(num(v))))}L`
const dblLit = (v: unknown) => {
  const n = num(v)
  return Number.isInteger(n) ? `${n}.0` : String(n)
}
const arr = (v: unknown, what: string): unknown[] => {
  if (!Array.isArray(v)) throw new Error(`expected an array for ${what}`)
  return v
}

/** A Java expression for a JSON value of the given type. */
export function javaValue(type: JavaType, v: unknown): string {
  switch (type) {
    case 'int': return intLit(v)
    case 'long': return longLit(v)
    case 'double': return dblLit(v)
    case 'boolean': return v ? 'true' : 'false'
    case 'char': return jchar(String(v))
    case 'String': return v === null ? 'null' : jstr(String(v))
    case 'int[]': return `new int[]{${arr(v, type).map(intLit).join(', ')}}`
    case 'long[]': return `new long[]{${arr(v, type).map(longLit).join(', ')}}`
    case 'double[]': return `new double[]{${arr(v, type).map(dblLit).join(', ')}}`
    case 'boolean[]': return `new boolean[]{${arr(v, type).map((x) => (x ? 'true' : 'false')).join(', ')}}`
    case 'char[]': return `new char[]{${arr(v, type).map((x) => jchar(String(x))).join(', ')}}`
    case 'String[]': return `new String[]{${arr(v, type).map((x) => (x === null ? 'null' : jstr(String(x)))).join(', ')}}`
    case 'int[][]': return `new int[][]{${arr(v, type).map((r) => `{${arr(r, type).map(intLit).join(', ')}}`).join(', ')}}`
    case 'char[][]': return `new char[][]{${arr(v, type).map((r) => `{${arr(r, type).map((x) => jchar(String(x))).join(', ')}}`).join(', ')}}`
    case 'List<Integer>': return `H.li(${javaValue('int[]', v)})`
    case 'List<String>': return `H.ls(${javaValue('String[]', v)})`
    case 'List<List<Integer>>': return `H.lli(${javaValue('int[][]', v)})`
    case 'List<List<String>>': return `H.lls(new String[][]{${arr(v, type).map((r) => `{${arr(r, type).map((x) => jstr(String(x))).join(', ')}}`).join(', ')}})`
    case 'ListNode': return `H.list(${javaValue('int[]', v)})`
    case 'TreeNode': return `H.tree(new Integer[]{${arr(v, type).map((x) => (x === null ? 'null' : intLit(x))).join(', ')}})`
  }
}

/** The Java declaration type for a variable holding the type. */
const declType = (t: JavaType) => t

// ---------- the program ----------

const LIST_NODE = String.raw`
class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}
`

const TREE_NODE = String.raw`
class TreeNode {
    int val;
    TreeNode left, right;
    TreeNode() {}
    TreeNode(int val) { this.val = val; }
    TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; }
}
`

/** Printing results as JSON, and building lists and trees. Only APIs both runners have. */
const HELPERS = String.raw`
final class H {
    static String q(String s) {
        if (s == null) return "null";
        StringBuilder b = new StringBuilder("\"");
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c == '\n') b.append("\\n");
            else if (c == '\t') b.append("\\t");
            else if (c == '\r') b.append("\\r");
            else if (c < 32) {
                String h = Integer.toHexString(c);
                b.append("\\u");
                for (int k = h.length(); k < 4; k++) b.append('0');
                b.append(h);
            } else b.append(c);
        }
        return b.append('"').toString();
    }
    static String s(int v) { return Integer.toString(v); }
    static String s(long v) { return Long.toString(v); }
    static String s(double v) { return (Double.isNaN(v) || Double.isInfinite(v)) ? q(Double.toString(v)) : Double.toString(v); }
    static String s(boolean v) { return v ? "true" : "false"; }
    static String s(char v) { return q(String.valueOf(v)); }
    static String s(String v) { return q(v); }
    static String s(int[] a) { if (a == null) return "null"; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(a[i]); } return b.append(']').toString(); }
    static String s(long[] a) { if (a == null) return "null"; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(a[i]); } return b.append(']').toString(); }
    static String s(double[] a) { if (a == null) return "null"; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(s(a[i])); } return b.append(']').toString(); }
    static String s(boolean[] a) { if (a == null) return "null"; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(a[i] ? "true" : "false"); } return b.append(']').toString(); }
    static String s(char[] a) { if (a == null) return "null"; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(s(a[i])); } return b.append(']').toString(); }
    static String s(String[] a) { if (a == null) return "null"; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(q(a[i])); } return b.append(']').toString(); }
    static String s(int[][] a) { if (a == null) return "null"; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(s(a[i])); } return b.append(']').toString(); }
    static String s(char[][] a) { if (a == null) return "null"; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(s(a[i])); } return b.append(']').toString(); }
    static String s(java.util.List<?> l) {
        if (l == null) return "null";
        StringBuilder b = new StringBuilder("[");
        int i = 0;
        for (Object o : l) { if (i++ > 0) b.append(','); b.append(any(o)); }
        return b.append(']').toString();
    }
    static String any(Object o) {
        if (o == null) return "null";
        if (o instanceof Integer) return s(((Integer) o).intValue());
        if (o instanceof Long) return s(((Long) o).longValue());
        if (o instanceof Double) return s(((Double) o).doubleValue());
        if (o instanceof Boolean) return s(((Boolean) o).booleanValue());
        if (o instanceof Character) return s(((Character) o).charValue());
        if (o instanceof String) return q((String) o);
        if (o instanceof java.util.List) return s((java.util.List<?>) o);
        return q(String.valueOf(o));
    }
    static String s(ListNode h) {
        StringBuilder b = new StringBuilder("[");
        int n = 0;
        for (ListNode p = h; p != null; p = p.next) {
            if (n > 0) b.append(',');
            b.append(p.val);
            if (++n > 100000) { b.append(",\"…cycle?\""); break; }
        }
        return b.append(']').toString();
    }
    static String s(TreeNode r) {
        java.util.ArrayList<String> out = new java.util.ArrayList<>();
        java.util.ArrayList<TreeNode> q = new java.util.ArrayList<>();
        q.add(r);
        for (int i = 0; i < q.size() && i < 200000; i++) {
            TreeNode t = q.get(i);
            if (t == null) { out.add("null"); continue; }
            out.add(Integer.toString(t.val));
            q.add(t.left);
            q.add(t.right);
        }
        int end = out.size();
        while (end > 0 && out.get(end - 1).equals("null")) end--;
        StringBuilder b = new StringBuilder("[");
        for (int i = 0; i < end; i++) { if (i > 0) b.append(','); b.append(out.get(i)); }
        return b.append(']').toString();
    }
    static java.util.List<Integer> li(int[] a) { java.util.ArrayList<Integer> l = new java.util.ArrayList<>(); for (int x : a) l.add(x); return l; }
    static java.util.List<String> ls(String[] a) { java.util.ArrayList<String> l = new java.util.ArrayList<>(); for (String x : a) l.add(x); return l; }
    static java.util.List<java.util.List<Integer>> lli(int[][] a) { java.util.ArrayList<java.util.List<Integer>> l = new java.util.ArrayList<>(); for (int[] r : a) l.add(li(r)); return l; }
    static java.util.List<java.util.List<String>> lls(String[][] a) { java.util.ArrayList<java.util.List<String>> l = new java.util.ArrayList<>(); for (String[] r : a) l.add(ls(r)); return l; }
    static ListNode list(int[] a) { ListNode d = new ListNode(0), t = d; for (int x : a) { t.next = new ListNode(x); t = t.next; } return d.next; }
    static TreeNode tree(Integer[] a) {
        if (a.length == 0 || a[0] == null) return null;
        TreeNode root = new TreeNode(a[0]);
        java.util.ArrayList<TreeNode> q = new java.util.ArrayList<>();
        q.add(root);
        int i = 1;
        for (int k = 0; k < q.size() && i < a.length; k++) {
            TreeNode t = q.get(k);
            if (i < a.length && a[i] != null) { t.left = new TreeNode(a[i]); q.add(t.left); }
            i++;
            if (i < a.length && a[i] != null) { t.right = new TreeNode(a[i]); q.add(t.right); }
            i++;
        }
        return root;
    }
}
`

/** How an error is described: on a JDK with the line in the learner's code; in the browser, its name. */
const errHelper = (runner: Runner) => runner === 'jdk'
  ? String.raw`
final class E {
    static String of(Throwable e) {
        String where = "";
        for (StackTraceElement f : e.getStackTrace()) {
            if (!f.getClassName().equals("Main") && !f.getClassName().equals("H") && f.getFileName() != null && f.getFileName().equals("Solution.java")) {
                where = " @" + f.getMethodName() + ":" + f.getLineNumber();
                break;
            }
        }
        String m = e.getMessage();
        return e.getClass().getName() + where + (m != null ? " :: " + m.replace('\n', ' ') : "");
    }
}
`
  : String.raw`
final class E {
    static String of(Throwable e) { return String.valueOf(e).replace('\n', ' '); }
}
`

export interface Program {
  /** The one source file (Solution.java: the learner's code first, so its line numbers stay as written). */
  source: string
  mainClass: 'Main'
  fileName: 'Solution.java'
  /** The learner's code ends at this line; anything after is the harness. */
  userLines: number
}

/** A `public` top-level class would have to be in its own file: drop the word (the code means the same). */
export function normaliseUserCode(code: string): string {
  return code.replace(/^(\s*)public\s+((?:final\s+|abstract\s+)*)(class|interface|enum|record)\s/gm, '$1$2$3 ')
}

/** Builds the program that runs `tests` against the learner's `code`. `marker` tags the result lines. */
export function buildProgram(problem: RunnableProblem, code: string, tests: readonly TestInput[], runner: Runner, marker: string): Program {
  const user = normaliseUserCode(code)
  const userLines = user.split('\n').length
  const defined = (name: string) => new RegExp(`\\bclass\\s+${name}\\b`).test(user)
  const m = problem.method
  const cases = tests.map((t, i) => {
    if (t.args.length !== m.params.length) throw new Error(`${problem.id}: test ${i + 1} has ${t.args.length} arguments, the method takes ${m.params.length}`)
    const decls = m.params.map((p, k) => `            ${declType(p.type)} a${k} = ${javaValue(p.type, t.args[k])};`).join('\n')
    const call = `new Solution().${m.name}(${m.params.map((_, k) => `a${k}`).join(', ')})`
    const result = m.returns === 'void'
      ? `            ${call};\n            String out = H.s(a${problem.inPlace ?? 0});`
      : `            ${m.returns} r = ${call};\n            String out = H.s(r);`
    return [
      `    static void t${i}() {`,
      `        System.out.println(P + " S ${i}");`,
      '        long t = System.currentTimeMillis();',
      '        try {',
      decls,
      result,
      `            System.out.println(P + " R ${i} " + (System.currentTimeMillis() - t) + " " + out);`,
      '        } catch (Throwable e) {',
      `            System.out.println(P + " E ${i} " + E.of(e));`,
      '        }',
      '    }',
    ].join('\n')
  })
  const source = [
    user,
    '',
    '// ---- test harness (added by the course; not part of your code) ----',
    // The helpers print lists and trees, so both node classes exist (the learner's own, if they wrote them).
    defined('ListNode') ? '' : LIST_NODE,
    defined('TreeNode') ? '' : TREE_NODE,
    HELPERS,
    errHelper(runner),
    'class Main {',
    `    static final String P = ${jstr(marker)};`,
    '    public static void main(String[] args) {',
    ...tests.map((_, i) => `        t${i}();`),
    `        System.out.println(P + " D");`,
    '    }',
    ...cases,
    '}',
    '',
  ].join('\n')
  return { source, mainClass: 'Main', fileName: 'Solution.java', userLines }
}

// ---------- reading the run ----------

export interface CaseResult {
  index: number
  status: 'pass' | 'fail' | 'error' | 'not-run'
  /** The returned value (parsed JSON), when there is one. */
  got?: unknown
  ms?: number
  /** For errors: a Java-style description. */
  error?: string
}

export type Verdict = 'accepted' | 'wrong' | 'runtime' | 'time' | 'compile' | 'internal'

export interface Judged {
  verdict: Verdict
  cases: CaseResult[]
  passed: number
  total: number
  /** What the program printed besides the results (the learner's own prints). */
  output: string
  /** Compile errors, or the runtime error in plain words. */
  message?: string
  /** For runtime errors: the error's Java name (drives mistake detection). */
  errorKind?: string
}

export interface RunOutput {
  stdout: string
  /** Compile diagnostics (javac), already in "line N: message" form. */
  compileErrors?: { line: number; message: string }[]
  /** The program stopped with an error the harness couldn't catch (a WebAssembly trap, a JS stack overflow). */
  crashed?: string
  timedOut?: boolean
  /** The in-browser compiler couldn't turn the program into WebAssembly (`crashed` says why). */
  buildFailed?: boolean
}

/** WebAssembly traps (browser runner) in Java terms. */
export function javaNameOfTrap(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('array element access out of bounds') || m.includes('out of bounds')) return 'java.lang.ArrayIndexOutOfBoundsException'
  if (m.includes('null')) return 'java.lang.NullPointerException'
  if (m.includes('divide by zero') || m.includes('division by zero')) return 'java.lang.ArithmeticException: / by zero'
  if (m.includes('call stack') || m.includes('too much recursion')) return 'java.lang.StackOverflowError'
  if (m.includes('cast')) return 'java.lang.ClassCastException'
  if (m.includes('out of memory')) return 'java.lang.OutOfMemoryError'
  return message
}

/** Explanations for the errors beginners hit most, keyed by Java name. */
export const ERROR_HELP: Record<string, string> = {
  'java.lang.ArrayIndexOutOfBoundsException': 'An index went past the end (or before the start) of an array. Check loop bounds (< length, not <=) and any i + 1 or i - 1.',
  'java.lang.StringIndexOutOfBoundsException': 'An index went outside a String. Check charAt and substring bounds.',
  'java.lang.IndexOutOfBoundsException': 'An index went outside a List. Check the size before get(i).',
  'java.lang.NullPointerException': 'Something was null when you used it: an empty list or tree node, or a value missing from a map.',
  'java.lang.ArithmeticException': 'Integer division or remainder by zero.',
  'java.lang.StackOverflowError': 'Recursion that never reaches its base case (or goes far too deep). Check the base case and that each call gets closer to it.',
  'java.lang.ClassCastException': 'A value was cast to a type it isn’t.',
  'java.lang.NumberFormatException': 'Text that isn’t a number was parsed as one.',
  'java.util.NoSuchElementException': 'Asked an empty collection or iterator for an element.',
  'java.lang.OutOfMemoryError': 'Too much memory: a structure grew without limit.',
}

export function errorName(desc: string): string {
  return desc.split(/[\s:@]/)[0]
}

const parseJson = (s: string): unknown => {
  try {
    return JSON.parse(s)
  } catch {
    return s
  }
}

// ---------- comparing ----------

const canon = (v: unknown): string => JSON.stringify(v)
const sortDeep = (v: unknown, depth: number): unknown => {
  if (!Array.isArray(v)) return v
  const inner = depth > 0 ? v.map((x) => sortDeep(x, depth - 1)) : v
  return [...inner].sort((a, b) => (canon(a) < canon(b) ? -1 : canon(a) > canon(b) ? 1 : 0))
}
const closeDeep = (a: unknown, b: unknown): boolean => {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b))
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => closeDeep(x, b[i]))
  return canon(a) === canon(b)
}

export function same(problem: Pick<Problem, 'compare'>, got: unknown, expect: unknown): boolean {
  switch (problem.compare ?? 'exact') {
    case 'unordered': return canon(sortDeep(got, 0)) === canon(sortDeep(expect, 0))
    case 'unordered-nested': return canon(sortDeep(got, 1)) === canon(sortDeep(expect, 1))
    case 'float': return closeDeep(got, expect)
    default: return canon(got) === canon(expect)
  }
}

// ---------- the verdict ----------

/** Reads a run of `buildProgram`'s output and decides. */
export function judge(problem: Pick<Problem, 'compare'>, tests: readonly { expect?: unknown }[], marker: string, run: RunOutput): Judged {
  const total = tests.length
  if (run.compileErrors?.length) {
    return {
      verdict: 'compile', cases: [], passed: 0, total, output: '',
      message: run.compileErrors.map((e) => `Line ${e.line}: ${e.message}`).join('\n'),
    }
  }
  const cases: CaseResult[] = tests.map((_, index) => ({ index, status: 'not-run' }))
  if (run.buildFailed) return { verdict: 'internal', cases, passed: 0, total, output: '', message: run.crashed }
  const mine: string[] = []
  const compile: { line: number; message: string }[] = []
  let started = -1
  let done = false
  for (const line of run.stdout.replace(/\r\n?/g, '\n').split('\n')) {
    if (!line.startsWith(`${marker} `)) {
      if (line || mine.length) mine.push(line)
      continue
    }
    const rest = line.slice(marker.length + 1)
    if (rest === 'D') {
      done = true
      continue
    }
    const kind = rest[0]
    const parts = rest.slice(2)
    // The Python driver reports code that doesn't compile as "C line json".
    if (kind === 'C') {
      const sp0 = parts.indexOf(' ')
      const msg = parseJson(parts.slice(sp0 + 1))
      compile.push({ line: Number(parts.slice(0, sp0)) || 0, message: typeof msg === 'string' ? msg : String(msg) })
      continue
    }
    const sp = parts.indexOf(' ')
    const i = Number(sp < 0 ? parts : parts.slice(0, sp))
    if (!Number.isInteger(i) || i < 0 || i >= total) continue
    if (kind === 'S') started = i
    else if (kind === 'R') {
      const after = parts.slice(sp + 1)
      const sp2 = after.indexOf(' ')
      const ms = Number(after.slice(0, sp2))
      const got = parseJson(after.slice(sp2 + 1))
      cases[i] = { index: i, status: same(problem, got, tests[i].expect) ? 'pass' : 'fail', got, ms }
    } else if (kind === 'E') {
      cases[i] = { index: i, status: 'error', error: parts.slice(sp + 1) }
    }
  }
  if (compile.length) {
    return { verdict: 'compile', cases, passed: 0, total, output: mine.join('\n').trim(), message: compile.map((e) => `Line ${e.line}: ${e.message}`).join('\n') }
  }
  // The program stopped (a trap, a stack overflow, or the time limit) during the test it had started.
  if (!done && started >= 0 && cases[started].status === 'not-run') {
    cases[started] = run.timedOut
      ? { index: started, status: 'error', error: 'Time limit exceeded' }
      : { index: started, status: 'error', error: run.crashed ? javaNameOfTrap(run.crashed) : 'The program stopped unexpectedly' }
  }
  const passed = cases.filter((c) => c.status === 'pass').length
  const output = mine.join('\n').replace(/\n+$/, '').slice(0, 20_000)
  const firstBad = cases.find((c) => c.status !== 'pass')
  if (!firstBad) return { verdict: 'accepted', cases, passed, total, output }
  if (run.timedOut) return { verdict: 'time', cases, passed, total, output, message: `Time limit exceeded on test ${firstBad.index + 1}.` }
  const err = cases.find((c) => c.status === 'error')
  if (err && (firstBad.status === 'error' || firstBad.status === 'not-run')) {
    const kind = errorName(err.error ?? '')
    return { verdict: 'runtime', cases, passed, total, output, message: `${err.error} (test ${err.index + 1})`, errorKind: kind }
  }
  if (firstBad.status === 'not-run' && !done) {
    return { verdict: 'internal', cases, passed, total, output, message: run.crashed ? javaNameOfTrap(run.crashed) : 'The program stopped before every test ran.' }
  }
  return { verdict: 'wrong', cases, passed, total, output, message: `Wrong answer on test ${firstBad.index + 1}.` }
}

/** A fresh marker for one run, so the learner's own prints can't be mistaken for results. */
export function newMarker(): string {
  const r = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 12) : Math.random().toString(36).slice(2, 14)
  return `@@${r}@@`
}
