'use client'

/**
 * Renders a step's blocks: text, lists, tables, tips, dry-run traces, runnable
 * Java, animations, and quick checks (graded on the server).
 */
import { useEffect, useMemo, useState } from 'react'

import { AlertIcon, BulbIcon, CheckIcon, PlayIcon } from '@/components/Icons'
import { ERROR_HELP, errorName, javaNameOfTrap } from '@/lib/learn/harness'
import { PY_ERROR_HELP } from '@/lib/learn/pyharness'
import type { PublicBlock, PublicQuizItem, QuizAnswer } from '@/lib/learn/public'

import { TRACERS } from '@/lib/learn/viz/tracers'

import JavaEditor from './JavaEditor'
import { jdkStatus, runInBrowser, runOnJdk, warmJava } from './javaRunner'
import type { JdkStatus, RunResult } from './javaRunner'
import { runPythonInBrowser, warmPython } from './pyRunner'
import VizPlayer from './VizPlayer'

export type Send = <T = Record<string, unknown>>(event: Record<string, unknown>) => Promise<T>

export default function Blocks({ blocks, topic, send }: { blocks: PublicBlock[]; topic: string; send: Send }) {
  return (
    <div className="lc-blocks">
      {blocks.map((b, i) => <BlockView key={i} b={b} topic={topic} send={send} />)}
    </div>
  )
}

function BlockView({ b, topic, send }: { b: PublicBlock; topic: string; send: Send }) {
  switch (b.t) {
    case 'p': return <p className="lc-p">{b.text}</p>
    case 'h': return <h3 className="lc-h">{b.text}</h3>
    case 'list': {
      const L = b.ordered ? 'ol' : 'ul'
      return (
        <div className="lc-list">
          {b.title && <h4>{b.title}</h4>}
          <L>{b.items.map((x, i) => <li key={i}>{x}</li>)}</L>
        </div>
      )
    }
    case 'table':
    case 'trace':
      return (
        <figure className={`lc-table ${b.t}`}>
          <div className="lc-table-scroll">
            <table>
              <thead><tr>{b.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
              <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
          {b.caption && <figcaption>{b.caption}</figcaption>}
        </figure>
      )
    case 'tip':
      return (
        <aside className={`lc-tip ${b.tone ?? 'tip'}`}>
          <span className="lc-tip-ico" aria-hidden="true">{b.tone === 'tip' || !b.tone ? <BulbIcon /> : <AlertIcon />}</span>
          <div>
            {b.title && <b>{b.title}</b>}
            <p>{b.text}</p>
          </div>
        </aside>
      )
    case 'java': return <JavaBlock code={b.code} title={b.title} runnable={b.runnable !== false} note={b.note} />
    case 'python': return <PythonBlock code={b.code} title={b.title} runnable={b.runnable !== false} note={b.note} />
    case 'viz': return <VizPlayer viz={b.viz} input={b.input as { array?: number[]; target?: number; n?: number } | undefined} caption={b.caption} />
    case 'quiz': return <QuizCard item={b.item} topic={topic} send={send} />
    case 'halving': return <Halving viz={b.viz} input={b.input as { array?: number[]; target?: number } | undefined} caption={b.caption} />
    case 'sandbox': return <p className="lc-missing">This sandbox is coming soon.</p>
  }
}

// ---------- a still of an animation: one row per comparison ----------

function Halving({ viz, input, caption }: { viz: string; input?: { array?: number[]; target?: number }; caption?: string }) {
  const rows = useMemo(() => {
    const tracer = TRACERS[viz]
    if (!tracer) return []
    const inp = { ...tracer.defaults, ...(input ?? {}) }
    const target = inp.target ?? 0
    const rows: { values: number[]; range?: [number, number]; mid: number; found: boolean; note: string }[] = []
    for (const s of tracer.trace(inp)) {
      if (s.state.kind !== 'array') continue
      const mid = s.state.pointers?.find((p) => p.name === 'mid')?.index
      if (mid === undefined) continue
      const v = s.state.values[mid]
      const note = v === target ? `Found ${target} at index ${mid}` : v < target ? `${v} < ${target} → go right` : `${v} > ${target} → go left`
      rows.push({ values: s.state.values, range: s.state.range, mid, found: v === target, note })
      // One row per comparison: the search ends at the match.
      if (v === target) break
    }
    return rows
  }, [viz, input])
  if (!rows.length) return null
  return (
    <figure className="lc-halving">
      <div className="lc-halving-rows">
        {rows.map((r, k) => (
          <div key={k} className="lc-halving-row">
            <span className="lc-halving-label">Check {k + 1}</span>
            <ol aria-label={`Check ${k + 1}: ${r.note}`}>
              {r.values.map((v, i) => {
                const out = r.range ? i < r.range[0] || i > r.range[1] : false
                return <li key={i} className={i === r.mid ? (r.found ? 'found' : 'mid') : out ? 'out' : ''}>{v}</li>
              })}
            </ol>
            <span className="lc-halving-note">{r.note}</span>
          </div>
        ))}
      </div>
      {caption && <figcaption>Fig. 1 · {caption}</figcaption>}
    </figure>
  )
}

// ---------- runnable Java ----------

/** The class that holds main (public class X), for the file name. */
export function mainClassOf(code: string): string {
  return /public\s+class\s+(\w+)/.exec(code)?.[1] ?? /class\s+(\w+)[^{]*\{[\s\S]*?static\s+void\s+main\s*\(/.exec(code)?.[1] ?? 'Main'
}

/** Plain words for a run's errors. */
export function describeRun(r: RunResult, lang: 'java' | 'python' = 'java'): { kind: 'ok' | 'compile' | 'runtime' | 'time' | 'build'; text: string; help?: string; lines?: number[] } {
  if (r.compileErrors?.length) return { kind: 'compile', text: r.compileErrors.map((e) => (e.line ? `Line ${e.line}: ${e.message}` : e.message)).join('\n'), lines: r.compileErrors.map((e) => e.line).filter(Boolean) }
  if (r.timedOut) return { kind: 'time', text: 'Stopped: it ran past the time limit. Look for a loop that never ends, or recursion with no base case.' }
  if (r.buildFailed) return { kind: 'build', text: r.crashed ?? 'Couldn’t build this program.' }
  if (r.crashed) {
    if (lang === 'python') {
      const line = Number(/\(line (\d+)\)$/.exec(r.crashed)?.[1] ?? 0)
      return { kind: 'runtime', text: r.crashed, help: PY_ERROR_HELP[errorName(r.crashed)], lines: line ? [line] : undefined }
    }
    const name = r.runner === 'browser' ? javaNameOfTrap(r.crashed) : r.crashed
    return { kind: 'runtime', text: name, help: ERROR_HELP[errorName(name)] }
  }
  return { kind: 'ok', text: '' }
}

// ---------- runnable Python ----------

export function PythonBlock({ code: initial, title, runnable = true, note, minHeight }: { code: string; title?: string; runnable?: boolean; note?: string; minHeight?: number }) {
  const [code, setCode] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<RunResult | null>(null)
  const [stdin, setStdin] = useState('')
  const [showInput, setShowInput] = useState(false)
  const readsInput = /\binput\s*\(|sys\.stdin/.test(code)

  useEffect(() => {
    if (runnable) warmPython()
  }, [runnable])

  const run = async () => {
    setBusy(true)
    setResult(null)
    setResult(await runPythonInBrowser(code, 5000, stdin))
    setBusy(false)
  }
  const d = result ? describeRun(result, 'python') : null

  return (
    <section className="lc-java" aria-label={title ?? 'Python example'}>
      <header>
        <b>{title ?? 'Python'}</b>
        {runnable && (
          <span className="lc-java-actions">
            {code !== initial && <button className="link-btn" onClick={() => { setCode(initial); setResult(null) }}>Reset</button>}
            {readsInput && <button className="link-btn" onClick={() => setShowInput((s) => !s)}>{showInput ? 'Hide input' : 'Input'}</button>}
            <button className="btn primary sm" onClick={() => void run()} disabled={busy}>
              {busy ? 'Running…' : <><PlayIcon />Run</>}
            </button>
          </span>
        )}
      </header>
      <JavaEditor lang="python" value={code} onChange={setCode} onRun={() => void run()} readOnly={!runnable} errorLines={d?.lines} label={title ?? 'Python code'} minHeight={minHeight} />
      {showInput && (
        <label className="lc-stdin">
          <span>Program input (what input() reads, one line per call)</span>
          <textarea value={stdin} onChange={(e) => setStdin(e.target.value)} rows={3} spellCheck={false} />
        </label>
      )}
      {note && <p className="lc-java-note">{note}</p>}
      {result && (
        <div className={`lc-out ${d!.kind}`} aria-live="polite">
          <div className="lc-out-head">
            <b>{d!.kind === 'ok' ? 'Output' : d!.kind === 'compile' ? 'Syntax error' : d!.kind === 'time' ? 'Time limit' : 'Error'}</b>
            <small>Python in your browser · {Math.round(result.ms)} ms</small>
          </div>
          {result.stdout && <pre>{result.stdout}</pre>}
          {d!.kind !== 'ok' && <pre className="lc-out-err">{d!.text}</pre>}
          {d!.help && <p className="lc-out-help">{d!.help}</p>}
          {!result.stdout && d!.kind === 'ok' && <p className="lc-out-help">(No output.)</p>}
        </div>
      )}
    </section>
  )
}

export function JavaBlock({ code: initial, title, runnable = true, note, minHeight }: { code: string; title?: string; runnable?: boolean; note?: string; minHeight?: number }) {
  const [code, setCode] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<RunResult | null>(null)
  const [jdk, setJdk] = useState<JdkStatus | null>(null)
  const [stdin, setStdin] = useState('')
  const [showInput, setShowInput] = useState(false)
  const needsJdk = /\bScanner\b|System\.in\b|printf|String\.format\(\s*"[^"]*%\.?\d*f|getMessage\(\)|getStackTrace/.test(code)

  useEffect(() => {
    if (runnable) warmJava()
  }, [runnable])
  useEffect(() => {
    if (runnable && needsJdk && !jdk) void jdkStatus().then(setJdk)
  }, [runnable, needsJdk, jdk])

  const run = async (where: 'browser' | 'jdk') => {
    setBusy(true)
    setResult(null)
    const cls = mainClassOf(code)
    const job = { source: code, fileName: `${cls}.java`, mainClass: cls, stdin }
    setResult(where === 'jdk' ? await runOnJdk(job, 5000) : await runInBrowser(job, 5000))
    setBusy(false)
  }
  const d = result ? describeRun(result) : null
  const preferJdk = needsJdk && jdk?.available

  return (
    <section className="lc-java" aria-label={title ?? 'Java example'}>
      <header>
        <b>{title ?? 'Java'}</b>
        {runnable && (
          <span className="lc-java-actions">
            {code !== initial && <button className="link-btn" onClick={() => { setCode(initial); setResult(null) }}>Reset</button>}
            {needsJdk && <button className="link-btn" onClick={() => setShowInput((s) => !s)}>{showInput ? 'Hide input' : 'Input'}</button>}
            <button className="btn primary sm" onClick={() => void run(preferJdk ? 'jdk' : 'browser')} disabled={busy}>
              {busy ? 'Running…' : <><PlayIcon />Run</>}
            </button>
          </span>
        )}
      </header>
      <JavaEditor value={code} onChange={setCode} onRun={() => void run(preferJdk ? 'jdk' : 'browser')} readOnly={!runnable} errorLines={d?.lines} label={title ?? 'Java code'} minHeight={minHeight} />
      {showInput && (
        <label className="lc-stdin">
          <span>Program input (what Scanner reads)</span>
          <textarea value={stdin} onChange={(e) => setStdin(e.target.value)} rows={3} spellCheck={false} />
        </label>
      )}
      {needsJdk && jdk && !jdk.available && (
        <p className="lc-java-note">This example uses full Java (Scanner, printf or exception details), which the in-browser Java can’t run. {jdk.reason}</p>
      )}
      {note && <p className="lc-java-note">{note}</p>}
      {result && (
        <div className={`lc-out ${d!.kind}`} aria-live="polite">
          <div className="lc-out-head">
            <b>{d!.kind === 'ok' ? 'Output' : d!.kind === 'compile' ? 'Doesn’t compile' : d!.kind === 'time' ? 'Time limit' : d!.kind === 'build' ? 'Couldn’t run here' : 'Runtime error'}</b>
            <small>{result.runner === 'jdk' ? 'Full Java (JDK)' : 'In your browser'} · {Math.round(result.ms)} ms</small>
          </div>
          {result.stdout && <pre>{result.stdout}</pre>}
          {d!.kind !== 'ok' && <pre className="lc-out-err">{d!.text}</pre>}
          {d!.help && <p className="lc-out-help">{d!.help}</p>}
          {!result.stdout && d!.kind === 'ok' && <p className="lc-out-help">(No output.)</p>}
        </div>
      )}
    </section>
  )
}

// ---------- quick checks ----------

export function QuizCard({ item, topic, send, onAnswer, number }: {
  /** Ordering items arrive shuffled from the server; the answer isn't here at all. */
  item: PublicQuizItem
  topic: string
  send?: Send
  /** Assessment mode: report the answer instead of grading it now. */
  onAnswer?: (answer: unknown) => void
  number?: number
}) {
  const [choice, setChoice] = useState<number | null>(null)
  const [multi, setMulti] = useState<Set<number>>(new Set())
  const [text, setText] = useState('')
  const [order, setOrder] = useState<string[]>(() => (item.kind === 'order' ? item.items : []))
  const [result, setResult] = useState<{ ok: boolean; why: string; answer?: QuizAnswer } | null>(null)
  const [busy, setBusy] = useState(false)
  const collect = Boolean(onAnswer)

  const answer = (): unknown => item.kind === 'choice' ? choice : item.kind === 'multi' ? [...multi] : item.kind === 'output' ? text : order
  const ready = item.kind === 'choice' ? choice !== null : item.kind === 'multi' ? multi.size > 0 : item.kind === 'output' ? text.trim() !== '' : true

  useEffect(() => {
    if (collect && ready) onAnswer!(answer())
    // Report whenever the answer changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [choice, multi, text, order])

  const check = async (given?: unknown) => {
    if (!send) return
    setBusy(true)
    try {
      const r = await send<{ ok: boolean; why: string; answer?: QuizAnswer }>({ type: 'quiz', topic, item: item.id, answer: given === undefined ? answer() : given })
      setResult({ ok: r.ok, why: r.why, answer: r.answer })
    } catch (e) {
      setResult({ ok: false, why: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }
  const move = (i: number, by: number) => {
    const j = i + by
    if (j < 0 || j >= order.length) return
    const next = [...order]
    ;[next[i], next[j]] = [next[j], next[i]]
    setOrder(next)
    setResult(null)
  }
  const locked = !collect && result !== null

  return (
    <section className={`lc-quiz ${result ? (result.ok ? 'right' : 'wrong') : ''}`} aria-label="Quick check">
      {!number && <small className="lc-quiz-tag">Quick check</small>}
      <p className="lc-quiz-q">{number ? <span className="lc-quiz-n">{number}</span> : null}{item.prompt}</p>
      {'code' in item && item.code && <pre className="lc-quiz-code">{item.code}</pre>}
      {item.kind === 'choice' && (
        <div className="lc-opts" role="radiogroup">
          {item.options.map((o, i) => (
            <label key={i} className={`lc-opt ${choice === i ? 'on' : ''} ${locked && i === choice && result?.ok ? 'correct' : ''} ${locked && choice === i && !result?.ok ? 'wrong' : ''}`}>
              {/* Picking an option is the answer: it's checked at once (the assessment collects instead). */}
              <input type="radio" name={item.id} checked={choice === i} onChange={() => { setChoice(i); setResult(null); if (!collect) void check(i) }} disabled={locked || busy} />
              {locked && i === choice && result?.ok && <CheckIcon />}
              <span>{o}</span>
            </label>
          ))}
        </div>
      )}
      {item.kind === 'multi' && (
        <div className="lc-opts">
          {item.options.map((o, i) => (
            <label key={i} className={`lc-opt ${multi.has(i) ? 'on' : ''} ${locked && Array.isArray(result?.answer) && (result.answer as number[]).includes(i) ? 'correct' : ''}`}>
              <input type="checkbox" checked={multi.has(i)} disabled={locked} onChange={() => {
                const n = new Set(multi)
                if (n.has(i)) n.delete(i)
                else n.add(i)
                setMulti(n)
                setResult(null)
              }} />
              <span>{o}</span>
            </label>
          ))}
        </div>
      )}
      {item.kind === 'output' && (
        <label className="lc-quiz-out">
          <span>Your answer</span>
          <input value={text} onChange={(e) => { setText(e.target.value); setResult(null) }} disabled={locked} spellCheck={false} autoComplete="off" />
        </label>
      )}
      {item.kind === 'order' && (
        <ol className="lc-order">
          {order.map((x, i) => (
            <li key={x}>
              <code>{x}</code>
              <span>
                <button className="lc-mini" onClick={() => move(i, -1)} disabled={i === 0 || locked} aria-label={`Move “${x}” up`}>↑</button>
                <button className="lc-mini" onClick={() => move(i, 1)} disabled={i === order.length - 1 || locked} aria-label={`Move “${x}” down`}>↓</button>
              </span>
            </li>
          ))}
        </ol>
      )}
      {!collect && (
        <div className="lc-quiz-foot">
          {result ? (
            <>
              <p className="lc-quiz-why" role="status"><b>{result.ok ? 'Right.' : 'Not quite.'}</b> {result.why}</p>
              {!result.ok && <button className="btn sm" onClick={() => setResult(null)}>Try again</button>}
            </>
          ) : item.kind === 'choice' ? (
            busy ? <p className="lc-quiz-why">Checking…</p> : null
          ) : (
            <button className="btn sm primary" onClick={() => void check()} disabled={!ready || busy}>{busy ? 'Checking…' : 'Check'}</button>
          )}
        </div>
      )}
    </section>
  )
}
