'use client'

/**
 * Write it and Test it: coding in the workspace.
 *
 * Write it: the topic's first problem, written from scratch. Run checks the
 * sample tests; once they pass, every test runs and the result counts. Hints
 * open one at a time; the solution opens after three runs (or every hint).
 * A failing run says what went wrong, on which line when it can tell.
 *
 * Test it: every problem in the topic. The ones the assessment needs are
 * marked; solving them finishes the step, the rest are practice. Run checks
 * the samples, Submit checks every test and records the result.
 *
 * The page only has the sample tests. Submit fetches every test's input,
 * runs the code here, and sends what it printed to the server, which checks
 * it against the expected outputs (those never reach the browser) and
 * records the verdict. Solutions come from the server when asked for.
 */
import { useEffect, useMemo, useState } from 'react'

import { describeRun } from '@/components/learn/Blocks'
import Blocks from '@/components/learn/Blocks'
import JavaEditor from '@/components/learn/JavaEditor'
import { jdkStatus, runInBrowser, runOnJdk, warmJava } from '@/components/learn/javaRunner'
import type { JdkStatus } from '@/components/learn/javaRunner'
import { runPythonInBrowser, warmPython } from '@/components/learn/pyRunner'
import { solutionOf, testInputs } from '@/components/learn/useCourse'
import { BulbIcon, CheckIcon, PlayIcon, XIcon } from '@/components/Icons'
import { buildProgram, ERROR_HELP, errorName, judge, newMarker } from '@/lib/learn/harness'
import type { Judged, RunOutput, TestInput } from '@/lib/learn/harness'
import { buildPyProgram, PY_ERROR_HELP, pySignature, pyType } from '@/lib/learn/pyharness'
import type { PublicProblem } from '@/lib/learn/public'
import type { Approach } from '@/lib/learn/types'
import { TRACERS } from '@/lib/learn/viz/tracers'

import { DIFF_LABEL, Foot, Line, show, store } from './shared'
import type { Send } from './shared'
import type { StageProps } from './shared'

type Problem = PublicProblem
/** A test as the page knows it: its input, and the expected output only when it's a sample (or the first failure). */
type RunTest = TestInput & { expect?: unknown; note?: string }
interface Run { judged: Judged; tests: RunTest[]; all: boolean; custom: boolean; runner: string; ms: number; n: number }
/** The server's verdict on a submission (lib/learn/store.ts). */
type Submitted = { ok: boolean; judged: Judged & { failed?: { index: number; args: unknown[]; expect: unknown; note?: string } } }

// ---------- running and judging ----------

type Lang = 'java' | 'python'

function useCode(slug: string, topic: string, p: Problem, lang: Lang, send: Send) {
  const key = `learn:${slug}:${p.id}`
  const [code, setCode] = useState('')
  const [hints, setHints] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [runs, setRuns] = useState(0)
  const [jdk, setJdk] = useState<JdkStatus | null>(null)
  const [runner, setRunner] = useState<'browser' | 'jdk'>('browser')
  const [busy, setBusy] = useState<null | 'run' | 'all'>(null)
  const [result, setResult] = useState<Run | null>(null)

  useEffect(() => {
    setCode(store.get(`${key}:code`) ?? p.starter)
    setHints(Number(store.get(`${key}:hints`) ?? 0))
    setRevealed(store.get(`${key}:revealed`) === '1')
    setRuns(Number(store.get(`${key}:runs`) ?? 0))
    setResult(null)
    if (lang === 'python') warmPython()
    else {
      warmJava()
      void jdkStatus().then(setJdk)
    }
  }, [p, key, lang])

  const edit = (v: string) => {
    setCode(v)
    store.set(`${key}:code`, v)
  }
  const openHint = () => {
    const n = Math.min(3, hints + 1)
    setHints(n)
    store.set(`${key}:hints`, String(n))
  }
  const reveal = () => {
    setRevealed(true)
    store.set(`${key}:revealed`, '1')
  }
  /** Build the program for these tests and run it here; `fix` tidies the verdict's message for this language. */
  const runHere = async (tests: readonly TestInput[]) => {
    const marker = newMarker()
    if (lang === 'python') {
      const prog = buildPyProgram(p, code, tests, marker)
      const r = await runPythonInBrowser(prog.source, p.timeLimitMs ?? 6000)
      const fix = (judged: Judged) => {
        const err = judged.cases.find((x) => x.status === 'error')?.error ?? ''
        if (/^NameError\b.*'Solution'|^AttributeError\b.*'Solution' object has no attribute/.test(err)) {
          judged.message = `The tests call Solution().${p.method.name}(…). Keep a class named Solution with that method name exactly (you can add other methods, functions and classes).`
        }
        return judged
      }
      return { marker, r, fix }
    }
    const prog = buildProgram(p, code, tests, runner === 'jdk' ? 'jdk' : 'browser', marker)
    const limit = p.timeLimitMs ?? 4000
    const job = { source: prog.source, fileName: prog.fileName, mainClass: prog.mainClass }
    const r = runner === 'jdk' ? await runOnJdk(job, limit) : await runInBrowser(job, limit)
    const fix = (judged: Judged) => {
      // Errors in the hidden test code mean the method doesn't match what the tests call.
      if (judged.verdict === 'compile' && r.compileErrors?.every((e) => e.line > prog.userLines)) {
        judged.message = `The tests call ${p.method.returns} ${p.method.name}(${p.method.params.map((x) => `${x.type} ${x.name}`).join(', ')}) on a class named Solution. Keep that class name and method signature exactly (you can add other methods and classes).`
      }
      return judged
    }
    return { marker, r, fix }
  }
  const counted = () => {
    const n = runs + 1
    setRuns(n)
    store.set(`${key}:runs`, String(n))
    return n
  }
  const failed = (message: string, tests: RunTest[], custom: boolean, n: number): Run =>
    ({ judged: { verdict: 'internal', cases: [], passed: 0, total: 0, output: '', message }, tests, all: false, custom, runner, ms: 0, n })

  /** Run on tests the page has (the samples, or the learner's own input) and judge here. */
  const exec = async (tests: RunTest[], custom = false): Promise<Run> => {
    setBusy('run')
    const n = counted()
    try {
      const { marker, r, fix } = await runHere(tests)
      const out: Run = { judged: fix(judge(p, tests, marker, r)), tests, all: false, custom, runner: r.runner, ms: r.ms, n }
      setResult(out)
      return out
    } catch (e) {
      const out = failed((e as Error).message, tests, custom, n)
      setResult(out)
      return out
    } finally {
      setBusy(null)
    }
  }

  /** Submit: run on every test's input, and let the server judge the output and record it. */
  const submit = async (): Promise<Run> => {
    setBusy('all')
    const n = counted()
    let tests: RunTest[] = []
    try {
      tests = (await testInputs(slug, topic, p.id)).tests
      const { marker, r, fix } = await runHere(tests)
      const run: RunOutput = { stdout: r.stdout, compileErrors: r.compileErrors, crashed: r.crashed, timedOut: r.timedOut, buildFailed: r.buildFailed }
      const res = await send<Submitted>({ type: 'problem', topic, problem: p.id, marker, run, hints, revealed })
      const { failed: bad, ...judged } = res.judged
      if (bad) tests = tests.map((x, i) => (i === bad.index ? { ...x, expect: bad.expect, ...(bad.note ? { note: bad.note } : {}) } : x))
      const out: Run = { judged: fix(judged), tests, all: true, custom: false, runner: r.runner, ms: r.ms, n }
      setResult(out)
      return out
    } catch (e) {
      const out = failed((e as Error).message, tests, false, n)
      setResult(out)
      return out
    } finally {
      setBusy(null)
    }
  }
  const errorLines = result?.judged.verdict === 'compile'
    ? describeRun({ runner: 'browser', ms: 0, stdout: '', compileErrors: result.judged.message?.split('\n').map((l) => ({ line: Number(/^Line (\d+)/.exec(l)?.[1] ?? 0), message: l })) }).lines
    : undefined
  return { code, edit, hints, openHint, revealed, reveal, runs, jdk, runner, setRunner, busy, result, setResult, exec, submit, errorLines }
}

/** What went wrong, on which line when a common mistake explains it. */
function diagnose(p: Problem, code: string, r: Run, lang: Lang = 'java'): { line?: number; text: string } | null {
  const j = r.judged
  if (j.verdict === 'accepted' || r.custom) return null
  if (lang === 'python') return diagnosePy(p, code, r)
  const lines = code.split('\n')
  const lineOf = (re: RegExp) => {
    const k = lines.findIndex((l) => re.test(l))
    return k >= 0 ? k + 1 : undefined
  }
  const bad = j.cases.find((c) => c.status === 'fail' || c.status === 'error')
  const args = bad ? r.tests[bad.index]?.args ?? [] : []
  const oneElement = args.some((a) => Array.isArray(a) && a.length === 1)
  const ltLoop = lineOf(/while\s*\(\s*\w+\s*<\s*\w+\s*\)/)
  if (j.verdict === 'wrong' && ltLoop && oneElement) {
    return { line: ltLoop, text: 'with one element, lo == hi, so lo < hi is false and the loop never checks it. The classic off-by-one: use lo <= hi when hi is the last index.' }
  }
  if (j.verdict === 'runtime' && /ArrayIndexOutOfBounds/i.test(j.errorKind ?? j.message ?? '')) {
    const hiLen = lineOf(/hi\s*=\s*\w+\.length\s*;/)
    if (hiLen) return { line: hiLen, text: 'hi starts at length, one past the last index, so a[mid] can read outside the array. Start at length - 1, or keep hi exclusive and loop while lo < hi.' }
  }
  if (j.verdict === 'time') {
    const stuck = lineOf(/\blo\s*=\s*mid\s*;/) ?? lineOf(/\bhi\s*=\s*mid\s*;/)
    if (stuck) return { line: stuck, text: 'when lo and hi are next to each other, mid can equal lo, so lo = mid stops moving and the loop never ends. Move past mid (mid + 1 or mid - 1).' }
    return { text: 'It ran past the time limit. Look for a loop whose bounds stop changing.' }
  }
  if (j.verdict === 'compile') {
    const first = /^Line (\d+): (.*)$/m.exec(j.message ?? '')
    return first ? { line: Number(first[1]), text: first[2] } : { text: j.message ?? 'It doesn’t compile.' }
  }
  if (j.verdict === 'runtime') return { text: `${j.message ?? 'Runtime error'}. ${ERROR_HELP[errorName(j.errorKind ?? '')] ?? ''}` }
  if (bad && bad.status === 'fail') {
    const note = r.tests[bad.index]?.note
    return { text: `Test ${bad.index + 1}${note ? ` (${note})` : ''} expected ${expected(r.tests[bad.index])} but your method returned ${show(bad.got)}. Walk through that input by hand.` }
  }
  return null
}

/** The same, for Python: the line comes from the error (" @method:line"). */
function diagnosePy(p: Problem, code: string, r: Run): { line?: number; text: string } | null {
  const j = r.judged
  const bad = j.cases.find((c) => c.status === 'fail' || c.status === 'error')
  if (j.verdict === 'compile') {
    const first = /^Line (\d+): (.*)$/m.exec(j.message ?? '')
    return first ? { line: Number(first[1]) || undefined, text: first[2] } : { text: j.message ?? 'It doesn’t run.' }
  }
  if (j.verdict === 'time') {
    const loop = code.split('\n').findIndex((l) => /^\s*while\b/.test(l))
    return { line: loop >= 0 ? loop + 1 : undefined, text: 'It ran past the time limit. Look for a loop whose condition never changes, or an approach slower than the constraints allow.' }
  }
  if (j.verdict === 'runtime') {
    const err = bad?.error ?? j.message ?? ''
    const line = Number(/@\w+:(\d+)/.exec(err)?.[1] ?? 0)
    const name = errorName(err)
    if (/NoneType/.test(err)) return { line: line || undefined, text: `${err.replace(/ @\w+:\d+/, '')}. Something is None here: an empty node, a missing return, or a function that only returns on some paths.` }
    return { line: line || undefined, text: `${j.message?.replace(/ @\w+:\d+/, '') ?? 'Runtime error'}. ${j.message?.startsWith('The tests call') ? '' : PY_ERROR_HELP[name] ?? ''}` }
  }
  if (bad && bad.status === 'fail') {
    const note = r.tests[bad.index]?.note
    const got = bad.got === null && p.method.returns !== 'void' ? ' (None: did every path return a value?)' : ''
    return { text: `Test ${bad.index + 1}${note ? ` (${note})` : ''} expected ${expected(r.tests[bad.index])} but your method returned ${show(bad.got)}${got}. Walk through that input by hand.` }
  }
  return null
}

/** Why the run over every test failed, in a phrase. */
function fullWhy(r: Run): string {
  const j = r.judged
  if (j.verdict === 'wrong') return `${j.passed} of ${j.total} tests pass`
  if (j.verdict === 'time') return 'it ran past the time limit'
  if (j.verdict === 'runtime') return j.message ?? 'a runtime error'
  return j.message ?? 'it couldn’t run'
}

function sig(p: Problem, lang: Lang = 'java') {
  if (lang === 'python') return `class Solution:\n    ${pySignature(p)}`
  return `${p.method.returns} ${p.method.name}(${p.method.params.map((x) => `${x.type} ${x.name}`).join(', ')})`
}
const argText = (p: Problem, args: unknown[]) => p.method.params.map((_, k) => show(args[k])).join(', ')
/** A test's expected output, where the page knows it (hidden tests' stay on the server). */
const expected = (t: RunTest | undefined) => (t && 'expect' in t ? show(t.expect) : 'something else')

function Example({ p, t, n }: { p: Problem; t: RunTest; n?: number }) {
  return (
    <div className="tw-example">
      {n !== undefined && <small>Example {n}</small>}
      <pre>{p.method.params.map((x, k) => `${x.name} = ${show(t.args[k])}`).join(', ')}{`\nreturns ${show(t.expect)}`}</pre>
      {t.note && <span>{t.note}</span>}
    </div>
  )
}

/** The test rows: input, expected, got. */
function Cases({ p, r }: { p: Problem; r: Run }) {
  const j = r.judged
  return (
    <ol className="tw-cases">
      {j.cases.filter((c) => c.status !== 'not-run').slice(0, 12).map((c) => (
        <li key={c.index} className={c.status}>
          <span className="tw-case-ico">{c.status === 'pass' ? <CheckIcon /> : <XIcon />}</span>
          <span><small>input</small><code>{argText(p, r.tests[c.index]?.args ?? [])}</code></span>
          <span><small>expected</small><code>{r.tests[c.index] && 'expect' in r.tests[c.index] ? show(r.tests[c.index].expect) : c.status === 'pass' ? show(c.got) : 'hidden'}</code></span>
          <span><small>got</small><code>{c.status === 'error' ? c.error ?? 'error' : show(c.got)}</code></span>
        </li>
      ))}
    </ol>
  )
}

function Hints({ slug, topic, p, hints, openHint, unlocked, solutionOpen, onSolution, after, lang = 'java' }: {
  slug: string; topic: string; p: Problem; hints: number; openHint: () => void; unlocked: boolean; solutionOpen: boolean; onSolution: () => void; after: string; lang?: Lang
}) {
  // The solutions come from the server once they're opened (opening them is recorded).
  const [approaches, setApproaches] = useState<Approach[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setApproaches(null)
    setError(null)
  }, [p.id])
  useEffect(() => {
    if (!solutionOpen || approaches) return
    let live = true
    solutionOf<Approach>(slug, topic, p.id).then((r) => live && setApproaches(r.approaches), (e: Error) => live && setError(e.message))
    return () => {
      live = false
    }
  }, [solutionOpen, approaches, slug, topic, p.id])
  return (
    <div className="tw-hints">
      <h3>Stuck? Hints open one at a time</h3>
      {p.hints.slice(0, hints).map((h, i) => (
        <div key={i} className={`tw-hint ${i === hints - 1 ? 'latest' : ''}`}><b>Hint {i + 1} · {['The idea', 'An approach', 'The strategy'][i]}</b><p>{h}</p></div>
      ))}
      {hints < 3 && <button className="tw-hint-next" onClick={openHint}>Hint {hints + 1} · {['The idea', 'An approach', 'The strategy'][hints]}<span aria-hidden="true">+</span></button>}
      {!solutionOpen && (
        <button className="tw-hint-sol" onClick={onSolution} disabled={!unlocked}>Show the solution<small>{unlocked ? 'won’t count if unsolved' : after}</small></button>
      )}
      {solutionOpen && !approaches && <p className="tw-note" role="status">{error ? `Couldn’t load the solution: ${error}` : 'Loading the solution…'}</p>}
      {solutionOpen && approaches && (
        <div className="tw-solutions">
          {approaches.map((a, i) => (
            <details key={i} open={i === approaches.length - 1}>
              <summary>{i + 1}. {a.title} <small>{a.time} time · {a.space} space</small></summary>
              <p>{a.idea}</p>
              <JavaEditor lang={lang} value={a.code} readOnly label={`Solution: ${a.title}`} />
              {a.tradeoff && <p className="tw-note">{a.tradeoff}</p>}
            </details>
          ))}
        </div>
      )}
    </div>
  )
}

function EditorHead({ c, file, children, lang = 'java' }: { c: ReturnType<typeof useCode>; file: string; children: React.ReactNode; lang?: Lang }) {
  return (
    <header className="tw-ed-head">
      <span className="tw-tab">{file}</span>
      {lang === 'python' ? <span className="tw-runner-label">Python · in browser</span> : c.jdk?.available ? (
        <select className="tw-runner" value={c.runner} onChange={(e) => c.setRunner(e.target.value as 'browser' | 'jdk')} aria-label="Where to run">
          <option value="browser">Java · in browser</option>
          <option value="jdk">Java · full JDK</option>
        </select>
      ) : <span className="tw-runner-label">Java · in browser</span>}
      <span className="tw-ed-actions">{children}</span>
    </header>
  )
}

// ---------- Write it ----------

export function WriteStage(props: StageProps) {
  const { t, slug, s, send, hint, prev, next, go, complete, done, course } = props
  const lang: Lang = course.lang === 'python' ? 'python' : 'java'
  const p = t.problems[0]
  const c = useCode(slug, t.id, p, lang, send)
  const samples = useMemo(() => p.tests.filter((x) => x.sample), [p])
  const solved = Boolean(s?.solved.includes(p.id))
  const [passed, setPassed] = useState(false)
  const [full, setFull] = useState<Run | null>(null)
  const [busyNext, setBusyNext] = useState(false)
  const tracer = (t.steps.visual ?? []).map((b) => (b.t === 'viz' ? TRACERS[b.viz] : undefined)).find(Boolean)

  useEffect(() => {
    if (hint) c.openHint()
    // Only when Hint is pressed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hint])

  const run = async () => {
    setFull(null)
    const r = await c.exec(samples)
    const ok = r.judged.verdict === 'accepted'
    setPassed(ok)
    if (ok) {
      // The samples pass: check every test on the server, which records it.
      const all = await c.submit()
      setFull(all)
      c.setResult(r)
    }
  }
  const r = c.result
  const dx = r ? diagnose(p, c.code, r, lang) : null
  const unlocked = c.runs >= 3 || c.hints >= 3 || solved
  const ready = passed || solved || done('write')
  const failCase = r?.judged.cases.find((x) => x.status !== 'pass' && x.status !== 'not-run')
  const failArgs = failCase ? r!.tests[failCase.index].args : null
  const canVisualise = Boolean(tracer && tracer.input === 'array-target' && failArgs && Array.isArray(failArgs[0]) && typeof failArgs[1] === 'number')

  const finish = async () => {
    setBusyNext(true)
    try {
      await complete('write')
    } finally {
      setBusyNext(false)
    }
    if (next) go(next.id)
  }
  const solution = () => {
    if (!solved && !c.revealed && !window.confirm('See the solution before solving it? You can still solve it afterwards, but it won’t count towards mastery.')) return
    c.reveal()
  }
  const visualise = () => {
    try {
      window.sessionStorage.setItem(`learn:viz-input:${t.id}`, JSON.stringify({ array: failArgs![0], target: failArgs![1] }))
    } catch {}
    go('watch')
  }

  return (
    <>
      <Line value={ready ? 1 : r ? r.judged.passed / Math.max(1, r.judged.total) : 0} />
      <div className="tw-body tw-code-stage">
        <section className="tw-brief">
          <small className="tw-eyebrow">Step 3 · Write it</small>
          <h2>Write {t.title.toLowerCase()} yourself</h2>
          <Blocks blocks={p.statement} topic="" send={async () => ({}) as never} />
          <pre className="tw-sig">{sig(p, lang)}</pre>
          <h3>Examples</h3>
          {samples.map((x, k) => <Example key={k} p={p} t={x} />)}
          <Hints slug={slug} topic={t.id} lang={lang} p={p} hints={c.hints} openHint={c.openHint} unlocked={unlocked} solutionOpen={c.revealed || solved} onSolution={solution} after={`after ${Math.max(0, 3 - c.runs)} more run${3 - c.runs === 1 ? '' : 's'}`} />
        </section>

        <section className="tw-ed" aria-label="Your code">
          <EditorHead lang={lang} c={c} file={lang === 'python' ? 'solution.py' : 'Solution.java'}>
            <button className="tw-ed-btn" onClick={() => { if (window.confirm('Replace your code with the starter?')) c.edit(p.starter) }}>Reset</button>
            {canVisualise && <button className="tw-ed-btn" onClick={visualise} title="Watch the algorithm on the input that failed">Visualise this test</button>}
            <button className="tw-ed-run" onClick={() => void run()} disabled={Boolean(c.busy)}><PlayIcon />{c.busy ? 'Running…' : 'Run'}<kbd>Ctrl ↵</kbd></button>
          </EditorHead>
          <div className="tw-ed-code">
            <JavaEditor lang={lang} value={c.code} onChange={c.edit} onRun={() => void run()} errorLines={dx?.line ? [dx.line] : c.errorLines} label="Your solution" minHeight={260} />
          </div>
          <div className="tw-results" aria-live="polite">
            {!r && <p className="tw-results-empty">Run your code to check it against the {samples.length} sample tests. <kbd>Ctrl</kbd> + <kbd>Enter</kbd> runs.</p>}
            {r && (
              <>
                <div className="tw-results-head">
                  <b>Run {r.n} · {r.tests.length} sample tests</b>
                  {r.judged.total > 0 && <span className="tw-pill ok">{r.judged.passed} passed</span>}
                  {r.judged.total - r.judged.passed > 0 && <span className="tw-pill bad">{r.judged.total - r.judged.passed} failed</span>}
                  {r.judged.verdict === 'compile' && <span className="tw-pill bad">{lang === 'python' ? 'Syntax error' : 'Doesn’t compile'}</span>}
                  <small>{r.runner === 'jdk' ? 'full Java' : lang === 'python' ? 'Python in your browser' : 'in your browser'} · {Math.round(r.ms)} ms</small>
                </div>
                {r.judged.verdict !== 'compile' && r.judged.verdict !== 'internal' && <Cases p={p} r={r} />}
                {r.judged.verdict === 'internal' && <pre className="tw-err">{r.judged.message}</pre>}
                {dx && <p className="tw-dx"><BulbIcon /><span>{dx.line && <b>Line {dx.line}: </b>}{dx.text}</span></p>}
                {passed && (
                  <p className={`tw-full ${full?.judged.verdict === 'accepted' ? 'ok' : full ? 'bad' : ''}`}>
                    {c.busy === 'all' || !full ? 'Samples pass. Checking every test…' : full.judged.verdict === 'accepted' ? `All ${full.judged.total} tests pass, hidden ones too. Test it is open.` : `The samples pass, but the full check didn’t: ${fullWhy(full)}. You can still go on; Test it has this problem too.`}
                  </p>
                )}
              </>
            )}
          </div>
        </section>
      </div>
      <Foot
        back={prev ? { label: prev.label, onClick: () => go(prev.id) } : undefined}
        text={ready ? 'Samples pass. On to Test it.' : `Pass all ${samples.length} samples to unlock ${next?.label ?? 'the next step'}`}
        next={next ? { label: `Next: ${next.label}`, onClick: () => void finish(), disabled: !ready, busy: busyNext } : undefined}
      />
    </>
  )
}

// ---------- Test it ----------

export function TestStage(props: StageProps & { problem?: string }) {
  const { t, slug, s, send, hint, prev, next, go, complete, done } = props
  const solvedSet = new Set(s?.solved ?? [])
  const required = t.assessment.problems
  const firstOpen = t.problems.find((x) => !solvedSet.has(x.id))?.id ?? t.problems[0].id
  const p = t.problems.find((x) => x.id === props.problem) ?? t.problems.find((x) => x.id === firstOpen)!
  const lang: Lang = props.course.lang === 'python' ? 'python' : 'java'
  const c = useCode(slug, t.id, p, lang, send)
  const at = t.problems.indexOf(p)
  const samples = useMemo(() => p.tests.filter((x) => x.sample), [p])
  const solved = solvedSet.has(p.id)
  const left = required.filter((id) => !solvedSet.has(id)).length
  const [custom, setCustom] = useState<string[] | null>(null)

  useEffect(() => {
    if (hint) c.openHint()
    // Only when Hint is pressed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hint])
  useEffect(() => setCustom(null), [p])
  // Every needed problem solved: the step is finished.
  useEffect(() => {
    if (s && !left && !done('test')) void complete('test')
  }, [s, left, done, complete])

  const submit = () => c.submit()
  const runCustom = async () => {
    try {
      await c.exec([{ args: (custom ?? []).map((x) => JSON.parse(x)), expect: null }], true)
    } catch {
      c.setResult({ judged: { verdict: 'internal', cases: [], passed: 0, total: 0, output: '', message: 'Each input must be valid JSON, like [1, 2, 3] or 7 or "text".' }, tests: [], all: false, custom: true, runner: c.runner, ms: 0, n: c.runs })
    }
  }
  const solution = () => {
    if (!solved && !c.revealed && !window.confirm('See the solutions before solving it? You can still solve it afterwards, but it won’t count towards mastery.')) return
    c.reveal()
  }
  const r = c.result
  const dx = r ? diagnose(p, c.code, r, lang) : null
  const accepted = r?.all && r.judged.verdict === 'accepted'
  const nextP = t.problems[at + 1]
  const solvedCount = t.problems.filter((x) => solvedSet.has(x.id)).length
  const goNext = nextP ? () => go('test', nextP.id) : next ? () => go(next.id) : undefined

  return (
    <>
      <Line value={solvedCount / t.problems.length} />
      <div className="tw-body tw-test">
        <nav className="tw-plist" aria-label="Problems">
          <div className="tw-plist-head">
            <b>{solvedCount} of {t.problems.length}</b> solved
            <i className="tw-meter"><em style={{ width: `${(solvedCount / t.problems.length) * 100}%` }} /></i>
            <p>Solve the {required.length} marked ones to finish this step. The rest stay here for practice.</p>
          </div>
          <ol>
            {t.problems.map((x) => (
              <li key={x.id}>
                <button className={`${x.id === p.id ? 'on' : ''} ${solvedSet.has(x.id) ? 'solved' : ''}`} onClick={() => go('test', x.id)} aria-current={x.id === p.id ? 'true' : undefined}>
                  <span className="tw-radio" aria-hidden="true">{solvedSet.has(x.id) && <CheckIcon />}</span>
                  <span>
                    <b>{x.title}</b>
                    <small className={`tw-diff ${x.difficulty}`}>{DIFF_LABEL[x.difficulty]}{required.includes(x.id) && <em>Needed</em>}</small>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <section className="tw-brief">
          <small className="tw-eyebrow">Problem {at + 1} of {t.problems.length} · {DIFF_LABEL[p.difficulty]}</small>
          <h2>{p.title}{solved && <span className="tw-solved"><CheckIcon />Solved</span>}</h2>
          <Blocks blocks={p.statement} topic="" send={async () => ({}) as never} />
          <pre className="tw-sig">{sig(p, lang)}</pre>
          {samples.map((x, k) => (
            <div key={k}><h3>Example {k + 1}</h3><Example p={p} t={x} /></div>
          ))}
          <h3>Constraints</h3>
          <ul className="tw-constraints">{p.constraints.map((x) => <li key={x}>{x}</li>)}<li>Aim for {p.expected.time} time, {p.expected.space} extra space</li></ul>
          <Hints slug={slug} topic={t.id} lang={lang} p={p} hints={c.hints} openHint={c.openHint} unlocked={c.hints >= 3 || solved || c.runs >= 3} solutionOpen={c.revealed || solved} onSolution={solution} after="after 3 runs or every hint" />
        </section>

        <section className="tw-ed" aria-label="Your solution">
          <EditorHead lang={lang} c={c} file={lang === 'python' ? 'solution.py' : 'Solution.java'}>
            <button className="tw-ed-btn" onClick={() => { if (window.confirm('Replace your code with the starter?')) c.edit(p.starter) }}>Reset</button>
            <button className="tw-ed-run" onClick={() => void c.exec(samples)} disabled={Boolean(c.busy)}><PlayIcon />{c.busy === 'run' ? 'Running…' : 'Run'}</button>
            <button className="tw-ed-submit" onClick={() => void submit()} disabled={Boolean(c.busy)}>{c.busy === 'all' ? 'Checking…' : 'Submit'}</button>
          </EditorHead>
          {accepted && (
            <div className="tw-accepted" role="status">
              <span className="tw-accepted-ico"><CheckIcon /></span>
              <div>
                <b>Accepted: all {r!.judged.total} tests passed</b>
                <small>{samples.length} sample + {p.hidden} hidden · {c.runs <= 1 ? 'first try' : `run ${c.runs}`}</small>
              </div>
              {goNext && <button onClick={goNext}>{nextP ? 'Next problem' : `Next: ${next?.label}`}</button>}
            </div>
          )}
          <div className="tw-ed-code">
            <JavaEditor lang={lang} value={c.code} onChange={c.edit} onRun={() => void c.exec(samples)} errorLines={dx?.line ? [dx.line] : c.errorLines} label="Your solution" minHeight={240} />
          </div>
          <div className="tw-results" aria-live="polite">
            {!r && <p className="tw-results-empty">{samples.length === 1 ? 'Run checks the sample.' : `Run checks the ${samples.length} samples.`} Submit checks every test, hidden ones too, and counts.</p>}
            {r && (
              <>
                <div className="tw-results-head">
                  <b>{r.custom ? 'Your input' : r.all ? 'Test results' : 'Sample tests'}</b>
                  {!r.custom && r.judged.total > 0 && <span className={`tw-pill ${r.judged.passed === r.judged.total ? 'ok' : 'bad'}`}>{r.judged.passed} / {r.judged.total}</span>}
                  {r.judged.verdict === 'compile' && <span className="tw-pill bad">{lang === 'python' ? 'Syntax error' : 'Doesn’t compile'}</span>}
                  {r.judged.verdict === 'wrong' && !r.custom && <span className="tw-pill bad">Wrong answer</span>}
                  {r.judged.verdict === 'runtime' && <span className="tw-pill bad">Runtime error</span>}
                  {r.judged.verdict === 'time' && <span className="tw-pill bad">Time limit</span>}
                  <small>{r.runner === 'jdk' ? 'full Java' : lang === 'python' ? 'Python in your browser' : 'in your browser'} · {Math.round(r.ms)} ms</small>
                </div>
                {r.custom ? (
                  <pre className="tw-err">{r.judged.cases[0] ? (r.judged.cases[0].status === 'error' ? r.judged.cases[0].error : `→ ${show(r.judged.cases[0].got)}`) : r.judged.message}</pre>
                ) : r.judged.verdict === 'internal' ? <pre className="tw-err">{r.judged.message}</pre> : r.judged.verdict !== 'compile' && <Cases p={p} r={r} />}
                {r.judged.verdict === 'runtime' && r.judged.message && <pre className="tw-err">{r.judged.message}</pre>}
                {dx && <p className="tw-dx"><BulbIcon /><span>{dx.line && <b>Line {dx.line}: </b>}{dx.text}</span></p>}
                {r.judged.output && <details className="tw-stdout"><summary>Your printed output</summary><pre>{r.judged.output}</pre></details>}
                {accepted && <p className="tw-note">Before moving on: can you say its time and space complexity? The target is {p.expected.time} time, {p.expected.space} space.</p>}
              </>
            )}
            <details className="tw-custom" onToggle={(e) => (e.currentTarget.open && !custom ? setCustom(samples[0]?.args.map((a) => JSON.stringify(a)) ?? p.method.params.map(() => '')) : undefined)}>
              <summary>Try your own input</summary>
              {custom && (
                <form onSubmit={(e) => { e.preventDefault(); void runCustom() }}>
                  {p.method.params.map((prm, i) => (
                    <label key={prm.name}>
                      <span>{prm.name} <small>{lang === 'python' ? pyType(prm.type) : prm.type}</small></span>
                      <input value={custom[i] ?? ''} onChange={(e) => setCustom(custom.map((x, k) => (k === i ? e.target.value : x)))} spellCheck={false} />
                    </label>
                  ))}
                  <button className="btn sm" disabled={Boolean(c.busy)}>Run with this input</button>
                </form>
              )}
            </details>
          </div>
        </section>
      </div>
      <Foot
        back={prev ? { label: prev.label, onClick: () => go(prev.id) } : undefined}
        text={left ? `${left} more problem${left === 1 ? '' : 's'} to finish this step` : 'Step finished. The rest are extra practice.'}
        next={nextP ? { label: 'Next problem', onClick: () => go('test', nextP.id) } : next ? { label: `Next: ${next.label}`, onClick: () => go(next.id) } : undefined}
      />
    </>
  )
}
