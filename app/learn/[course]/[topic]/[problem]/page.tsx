'use client'

/**
 * A coding problem: the statement on the left (with hints that open one at a
 * time, and solutions once you've solved it), a Java editor on the right. Run
 * checks the samples (or your own input); Submit checks every test. Your draft
 * is kept in this browser.
 */
import { use, useEffect, useMemo, useState } from 'react'

import Blocks, { describeRun } from '@/components/learn/Blocks'
import JavaEditor from '@/components/learn/JavaEditor'
import { jdkStatus, runInBrowser, runOnJdk, warmJava } from '@/components/learn/javaRunner'
import type { JdkStatus } from '@/components/learn/javaRunner'
import { useActiveTime, useLearn } from '@/components/learn/useLearn'
import { ArrowRightIcon, CheckIcon, ChevronLeft, ChevronRight } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { buildProgram, ERROR_HELP, errorName, judge, newMarker } from '@/lib/learn/harness'
import type { Judged } from '@/lib/learn/harness'
import { findLearnCourse, findTopic } from '@/lib/learn'
import type { Problem, TestCase } from '@/lib/learn'

const DIFF_LABEL: Record<string, string> = { beginner: 'Beginner', easy: 'Easy', medium: 'Medium', hard: 'Hard', advanced: 'Advanced' }
const store = {
  get: (k: string) => {
    try {
      return window.localStorage.getItem(k)
    } catch {
      return null
    }
  },
  set: (k: string, v: string) => {
    try {
      window.localStorage.setItem(k, v)
    } catch {
      /* private mode: drafts are a convenience */
    }
  },
}
const show = (v: unknown) => JSON.stringify(v)

type Tab = 'problem' | 'hints' | 'solutions'

export default function ProblemPage({ params }: { params: Promise<{ course: string; topic: string; problem: string }> }) {
  const { course: slug, topic: topicId, problem: problemId } = use(params)
  const course = findLearnCourse(slug)
  const ref = course ? findTopic(course, topicId) : undefined
  const p = ref?.topic.problems.find((x) => x.id === problemId)
  const navigate = useNavigate()
  const { summary, send } = useLearn(slug)
  useActiveTime(slug)
  const [tab, setTab] = useState<Tab>('problem')
  const [code, setCode] = useState('')
  const [hints, setHints] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [busy, setBusy] = useState<null | 'run' | 'submit'>(null)
  const [result, setResult] = useState<{ judged: Judged; tests: TestCase[]; submit: boolean; custom: boolean; runner: string; ms: number } | null>(null)
  const [jdk, setJdk] = useState<JdkStatus | null>(null)
  const [runner, setRunner] = useState<'browser' | 'jdk'>('browser')
  const [custom, setCustom] = useState<string[] | null>(null)
  const key = `learn:${slug}:${problemId}`

  useEffect(() => {
    if (!p) return
    setCode(store.get(`${key}:code`) ?? p.starter)
    setHints(Number(store.get(`${key}:hints`) ?? 0))
    setRevealed(store.get(`${key}:revealed`) === '1')
    warmJava()
    void jdkStatus().then(setJdk)
  }, [p, key])

  const solved = Boolean(summary?.solved.includes(problemId))
  const samples = useMemo(() => p?.tests.filter((t) => t.sample) ?? [], [p])
  if (!course || !ref || !p) {
    return (
      <div className="lp wide">
        <h1>Problem not found</h1>
        <button className="btn" onClick={() => navigate(`/learn/${slug}`)}>Back to the course</button>
      </div>
    )
  }
  const t = ref.topic
  const list = t.problems
  const at = list.findIndex((x) => x.id === p.id)
  const nextP = list[at + 1]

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
    if (!solved && !revealed) {
      if (!window.confirm('Reveal the solutions before solving it? You can still solve it afterwards, but it won’t count towards mastery.')) return
      setRevealed(true)
      store.set(`${key}:revealed`, '1')
    }
    setTab('solutions')
  }

  const run = async (mode: 'run' | 'submit' | 'custom') => {
    let tests: TestCase[]
    if (mode === 'custom') {
      try {
        tests = [{ args: (custom ?? []).map((x) => JSON.parse(x)), expect: null }]
      } catch {
        setResult({ judged: { verdict: 'internal', cases: [], passed: 0, total: 0, output: '', message: 'Each input must be valid JSON, like [1, 2, 3] or 7 or "text".' }, tests: [], submit: false, custom: true, runner, ms: 0 })
        return
      }
    } else tests = mode === 'submit' ? p.tests : samples
    setBusy(mode === 'submit' ? 'submit' : 'run')
    setResult(null)
    const marker = newMarker()
    let prog
    try {
      prog = buildProgram(p, code, tests, runner === 'jdk' ? 'jdk' : 'browser', marker)
    } catch (e) {
      setBusy(null)
      setResult({ judged: { verdict: 'internal', cases: [], passed: 0, total: 0, output: '', message: (e as Error).message }, tests, submit: false, custom: mode === 'custom', runner, ms: 0 })
      return
    }
    const limit = p.timeLimitMs ?? 4000
    const job = { source: prog.source, fileName: prog.fileName, mainClass: prog.mainClass }
    const r = runner === 'jdk' ? await runOnJdk(job, limit) : await runInBrowser(job, limit)
    const judged = judge(p, tests, marker, r)
    // Errors in the hidden test code mean the method doesn't match what the tests call.
    if (judged.verdict === 'compile' && r.compileErrors?.every((e) => e.line > prog.userLines)) {
      judged.message = `The tests call ${p.method.returns} ${p.method.name}(${p.method.params.map((x) => `${x.type} ${x.name}`).join(', ')}) on a class named Solution. Keep that class name and method signature exactly (you can add other methods and classes).`
    }
    setResult({ judged, tests, submit: mode === 'submit', custom: mode === 'custom', runner: r.runner, ms: r.ms })
    setBusy(null)
    if (mode === 'submit') {
      void send({ type: 'problem', topic: t.id, problem: p.id, verdict: judged.verdict, passed: judged.passed, total: judged.total, errorKind: judged.errorKind, hints, revealed }).catch(() => {})
    }
  }

  return (
    <div className="lp">
      <header className="lp-top">
        <button className="lp-back" onClick={() => navigate(`/learn/${slug}/${t.id}?step=problems`)}><ChevronLeft />{t.title}</button>
        <span className="lp-pos">Problem {at + 1} of {list.length}</span>
        {nextP && <button className="link-btn" onClick={() => navigate(`/learn/${slug}/${t.id}/${nextP.id}`)}>Next: {nextP.title}<ChevronRight /></button>}
      </header>
      <div className="lp-grid">
        <section className="lp-left">
          <div className="lp-head">
            <h1>{p.title}</h1>
            <span className={`lt-diff ${p.difficulty}`}>{DIFF_LABEL[p.difficulty]}</span>
            {solved && <span className="lp-solved"><CheckIcon />Solved</span>}
          </div>
          <div className="lp-tabs" role="tablist">
            {(['problem', 'hints', 'solutions'] as Tab[]).map((x) => (
              <button key={x} role="tab" aria-selected={tab === x} className={tab === x ? 'on' : ''} onClick={() => (x === 'solutions' && !solved && hints < 3 && !revealed ? reveal() : setTab(x))}>
                {x === 'problem' ? 'Problem' : x === 'hints' ? `Hints ${hints}/3` : 'Solutions'}
              </button>
            ))}
          </div>
          <div className="lp-panel">
            {tab === 'problem' && <Statement p={p} samples={samples} />}
            {tab === 'hints' && (
              <div className="lp-hints">
                {p.hints.slice(0, hints).map((h, i) => (
                  <div key={i} className="lp-hint"><b>{['The idea', 'An approach', 'The strategy'][i]}</b><p>{h}</p></div>
                ))}
                {hints < 3 ? (
                  <button className="btn" onClick={openHint}>Show hint {hints + 1} of 3</button>
                ) : (
                  <p className="lp-note">That’s every hint. The full solutions are open now; try writing it yourself first.</p>
                )}
                <p className="lp-note">Hints are free to use. Revealing a solution before you solve it means this problem won’t count towards mastery.</p>
              </div>
            )}
            {tab === 'solutions' && (
              <div className="lp-solutions">
                {p.approaches.map((a, i) => (
                  <section key={i} className="lp-approach">
                    <h3>{i + 1}. {a.title}</h3>
                    <p>{a.idea}</p>
                    <JavaEditor value={a.code} readOnly label={`Solution: ${a.title}`} />
                    <p className="lp-cx">Time <b>{a.time}</b> · Space <b>{a.space}</b></p>
                    {a.tradeoff && <p className="lp-note">{a.tradeoff}</p>}
                  </section>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="lp-right" aria-label="Your solution">
          <div className="lp-toolbar">
            <b>Java</b>
            {jdk?.available && (
              <label className="lp-runner">
                <select value={runner} onChange={(e) => setRunner(e.target.value as 'browser' | 'jdk')} aria-label="Where to run">
                  <option value="browser">In the browser</option>
                  <option value="jdk">Full Java (JDK)</option>
                </select>
              </label>
            )}
            <button className="link-btn" onClick={() => { if (window.confirm('Replace your code with the starter?')) edit(p.starter) }}>Reset</button>
            <button className="btn sm" onClick={() => void run('run')} disabled={Boolean(busy)}>{busy === 'run' ? 'Running…' : 'Run samples'}</button>
            <button className="btn sm primary" onClick={() => void run('submit')} disabled={Boolean(busy)}>{busy === 'submit' ? 'Checking…' : 'Submit'}</button>
          </div>
          <JavaEditor value={code} onChange={edit} onRun={() => void run('run')} errorLines={result ? describeRun({ runner: 'browser', ms: 0, stdout: '', compileErrors: result.judged.verdict === 'compile' ? result.judged.message?.split('\n').map((l) => ({ line: Number(/^Line (\d+)/.exec(l)?.[1] ?? 0), message: l })) : undefined }).lines : undefined} label="Your solution" minHeight={320} />
          <details className="lp-custom" onToggle={(e) => (e.currentTarget.open && !custom ? setCustom(samples[0]?.args.map((a) => JSON.stringify(a)) ?? p.method.params.map(() => '')) : undefined)}>
            <summary>Try your own input</summary>
            {custom && (
              <form onSubmit={(e) => { e.preventDefault(); void run('custom') }}>
                {p.method.params.map((prm, i) => (
                  <label key={prm.name}>
                    <span>{prm.name} <small>{prm.type}</small></span>
                    <input value={custom[i] ?? ''} onChange={(e) => setCustom(custom.map((c, k) => (k === i ? e.target.value : c)))} spellCheck={false} />
                  </label>
                ))}
                <button className="btn sm" disabled={Boolean(busy)}>Run with this input</button>
              </form>
            )}
          </details>
          {result && <Results r={result} p={p} onNext={nextP ? () => navigate(`/learn/${slug}/${t.id}/${nextP.id}`) : undefined} />}
        </section>
      </div>
    </div>
  )
}

function Statement({ p, samples }: { p: Problem; samples: TestCase[] }) {
  return (
    <div className="lp-statement">
      <Blocks blocks={p.statement} topic="" send={async () => ({}) as never} />
      <h3>Method</h3>
      <pre className="lp-sig">{`${p.method.returns} ${p.method.name}(${p.method.params.map((x) => `${x.type} ${x.name}`).join(', ')})`}</pre>
      {samples.map((s, i) => (
        <div key={i} className="lp-example">
          <b>Example {i + 1}</b>
          <pre>{p.method.params.map((x, k) => `${x.name} = ${show(s.args[k])}`).join('\n')}{`\n→ ${show(s.expect)}`}</pre>
          {s.note && <small>{s.note}</small>}
        </div>
      ))}
      <h3>Constraints</h3>
      <ul className="lp-constraints">{p.constraints.map((c) => <li key={c}>{c}</li>)}</ul>
      <p className="lp-note">Aim for {p.expected.time} time and {p.expected.space} extra space.</p>
    </div>
  )
}

function Results({ r, p, onNext }: { r: { judged: Judged; tests: TestCase[]; submit: boolean; custom: boolean; runner: string; ms: number }; p: Problem; onNext?: () => void }) {
  const j = r.judged
  const title = r.custom && j.verdict !== 'compile' && j.verdict !== 'internal'
    ? 'Your input'
    : { accepted: r.submit ? 'Accepted' : 'Samples pass', wrong: 'Wrong answer', runtime: 'Runtime error', time: 'Time limit exceeded', compile: 'Doesn’t compile', internal: 'Couldn’t run' }[j.verdict]
  const firstBad = j.cases.find((c) => c.status !== 'pass')
  const help = j.errorKind ? ERROR_HELP[errorName(j.errorKind)] : undefined
  return (
    <section className={`lp-result ${r.custom ? 'custom' : j.verdict}`} aria-live="polite">
      <div className="lp-result-head">
        <b>{title}</b>
        <small>{!r.custom && j.total ? `${j.passed} of ${j.total} tests passed · ` : ''}{r.runner === 'jdk' ? 'full Java' : 'in your browser'} · {Math.round(r.ms)} ms</small>
      </div>
      {j.message && !r.custom && j.verdict !== 'wrong' && <pre className="lp-err">{j.message}</pre>}
      {help && <p className="lp-note">{help}</p>}
      {r.custom && j.cases[0] && (
        <pre>{j.cases[0].status === 'error' ? j.cases[0].error : `→ ${show(j.cases[0].got)}`}</pre>
      )}
      {!r.custom && j.total > 0 && (
        <ol className="lp-cases">
          {j.cases.map((c) => (
            <li key={c.index} className={c.status} title={r.tests[c.index]?.note}>{c.status === 'pass' ? <CheckIcon /> : c.index + 1}</li>
          ))}
        </ol>
      )}
      {!r.custom && firstBad && firstBad.status !== 'not-run' && j.verdict !== 'compile' && (
        <div className="lp-fail">
          <b>Test {firstBad.index + 1}{r.tests[firstBad.index]?.note ? ` (${r.tests[firstBad.index].note})` : ''}</b>
          <pre>{p.method.params.map((x, k) => `${x.name} = ${show(r.tests[firstBad.index].args[k])}`).join('\n')}{`\nexpected ${show(r.tests[firstBad.index].expect)}`}{firstBad.status === 'fail' ? `\nyours    ${show(firstBad.got)}` : `\n${firstBad.error ?? ''}`}</pre>
        </div>
      )}
      {j.output && <details className="lp-stdout"><summary>Your printed output</summary><pre>{j.output}</pre></details>}
      {j.verdict === 'accepted' && r.submit && (
        <div className="lp-next">
          <p>Before moving on: can you say its time and space complexity? The target here is {p.expected.time} time, {p.expected.space} space.</p>
          {onNext && <button className="btn primary" onClick={onNext}>Next problem<ArrowRightIcon /></button>}
        </div>
      )}
    </section>
  )
}
