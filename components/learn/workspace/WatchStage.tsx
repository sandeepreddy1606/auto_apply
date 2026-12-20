'use client'

/**
 * Watch it run: the topic's animation, one step at a time. On the left, what
 * this step does in words, and at each decision a prediction ("which part do
 * we keep?") that you answer before the animation moves on. On the right, the
 * array with lo, mid and hi, the Java with the running line, and the
 * variables as they change. Keys: ← → step, Space plays, 1 and 2 answer.
 *
 * Animations that aren't a search over an array (sorting, recursion) play in
 * the standard player instead.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'

import Blocks from '@/components/learn/Blocks'
import JavaEditor from '@/components/learn/JavaEditor'
import VizPlayer from '@/components/learn/VizPlayer'
import { BulbIcon, ExternalIcon, PauseIcon, PlayIcon, RestartIcon, StepBackIcon, StepForwardIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import type { PublicBlock as Block } from '@/lib/learn/public'
import { javaOf } from '@/lib/learn/viz'
import type { ArrayState, VizStep } from '@/lib/learn/viz'
import { TRACERS } from '@/lib/learn/viz/tracers'

import { Foot, Line } from './shared'
import type { StageProps } from './shared'

type Input = { array?: number[]; target?: number; n?: number }
type Side = 'left' | 'right'
const SPEEDS = [1, 2, 0.5]
const BASE_MS = 1100

const pascal = (s: string) => s.replace(/(^|[\s-])(\w)/g, (_, __, c: string) => c.toUpperCase()).replace(/[^\w]/g, '')

/** A short heading for a step, from what changed. */
function titleOf(steps: VizStep[], i: number, target: number | undefined): string {
  const st = steps[i].state
  if (st.kind !== 'array') return `Step ${i + 1}`
  const mid = st.pointers?.find((p) => p.name === 'mid')?.index
  if (mid !== undefined && st.values[mid] === target) return 'Found it'
  if (mid !== undefined) {
    const before = steps.slice(0, i).some((x) => x.state.kind === 'array' && x.state.pointers?.some((p) => p.name === 'mid'))
    return before ? 'Check the middle again' : 'Check the middle'
  }
  if (i === 0) return 'Start with the whole array'
  if (i === steps.length - 1) return st.marks && Object.values(st.marks).includes('found') ? 'Found it' : 'It isn’t there'
  const prev = steps[i - 1].state
  if (prev.kind === 'array' && prev.range && st.range) return st.range[0] > prev.range[0] ? 'Keep the right part' : 'Keep the left part'
  return `Step ${i + 1}`
}

export default function WatchStage(props: StageProps) {
  const { t, next, prev, complete, go, done } = props
  const visual = t.steps.visual ?? []
  const dryrun = t.steps.dryrun ?? []
  const vizBlocks = visual.filter((b): b is Extract<Block, { t: 'viz' }> => b.t === 'viz')
  const main = vizBlocks[0]
  const tracer = main ? TRACERS[main.viz] : undefined
  const guided = Boolean(tracer && tracer.input === 'array-target')
  const [reached, setReached] = useState(done('watch'))
  const [busy, setBusy] = useState(false)

  const finish = async () => {
    setBusy(true)
    try {
      await complete('watch')
    } finally {
      setBusy(false)
    }
    if (next) go(next.id)
  }
  const foot = (
    <Foot
      back={prev ? { label: prev.label, onClick: () => go(prev.id) } : undefined}
      text={guided ? <span className="tw-keys">Shortcuts: <kbd>←</kbd><kbd>→</kbd> step · <kbd>Space</kbd> play · <kbd>1</kbd><kbd>2</kbd> answer</span> : visual.some((b) => b.t === 'viz') ? 'Play it, then step through it yourself' : 'Follow it row by row, then answer the check'}
      next={next ? { label: `Next: ${next.label}`, onClick: () => void finish(), disabled: guided && !reached, busy } : undefined}
    />
  )

  if (!guided || !tracer || !main) {
    // Not a search over an array: the standard player, with the step's text and the dry run.
    return (
      <>
        <Line value={reached ? 1 : 0.5} />
        <div className="tw-body tw-plain">
          <div className="tw-plain-col">
            <small className="tw-eyebrow">Step 2 · {props.course.lang === 'design' ? 'Walk through' : 'Watch it run'}</small>
            <Blocks blocks={[...visual, ...dryrun]} topic={t.id} send={props.send} />
          </div>
        </div>
        {foot}
      </>
    )
  }
  return (
    <>
      <Guided {...props} tracerId={main.viz} input={main.input as Input | undefined} onEnd={() => setReached(true)} reached={reached} intro={visual.filter((b) => b.t !== 'viz')} extra={vizBlocks.slice(1)} dryrun={dryrun} />
      {foot}
    </>
  )
}

function Guided({ t, slug, send, hint, tracerId, input, onEnd, reached, intro, extra, dryrun }: StageProps & {
  tracerId: string; input?: Input; onEnd: () => void; reached: boolean; intro: Block[]; extra: Block[]; dryrun: Block[]
}) {
  const navigate = useNavigate()
  const tracer = TRACERS[tracerId]
  const initial = useMemo<Input>(() => ({ ...tracer.defaults, ...(input ?? {}) }), [tracer, input])
  const [cur, setCur] = useState<Input>(initial)
  const steps = useMemo(() => tracer.trace(cur), [tracer, cur])
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [answers, setAnswers] = useState<Map<number, Side>>(new Map())
  const [showHint, setShowHint] = useState(false)
  const [own, setOwn] = useState(false)
  const [draft, setDraft] = useState({ array: (initial.array ?? []).join(', '), target: String(initial.target ?? '') })
  const [inputError, setInputError] = useState('')
  const target = cur.target

  // Where the learner must predict: a middle that isn't the target, and the side the next step keeps.
  const decisions = useMemo(() => {
    const m = new Map<number, { side: Side; mid: number; lo: number; hi: number; v: number }>()
    steps.forEach((s, k) => {
      const nx = steps[k + 1]?.state
      if (s.state.kind !== 'array' || !nx || nx.kind !== 'array' || !nx.range) return
      const mid = s.state.pointers?.find((p) => p.name === 'mid')?.index
      if (mid === undefined || s.state.values[mid] === target) return
      const lo = s.state.range?.[0] ?? 0
      const hi = s.state.range?.[1] ?? s.state.values.length - 1
      m.set(k, { side: nx.range[0] > mid ? 'right' : 'left', mid, lo, hi, v: s.state.values[mid] })
    })
    return m
  }, [steps, target])

  useEffect(() => {
    setI(0)
    setPlaying(false)
    setAnswers(new Map())
  }, [steps])
  // "Visualise this test" in Write it hands over the input that failed.
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(`learn:viz-input:${t.id}`)
      if (!raw) return
      window.sessionStorage.removeItem(`learn:viz-input:${t.id}`)
      const v = JSON.parse(raw) as { array: number[]; target: number }
      const sorted = [...v.array].sort((a, b) => a - b)
      setDraft({ array: sorted.join(', '), target: String(v.target) })
      setOwn(true)
      setCur({ array: sorted, target: v.target })
    } catch {}
  }, [t.id])
  useEffect(() => {
    if (i >= steps.length - 1) onEnd()
  }, [i, steps.length, onEnd])

  const waiting = decisions.has(i) && !answers.has(i)
  const forward = useCallback(() => {
    if (waiting) return
    setI((x) => Math.min(steps.length - 1, x + 1))
  }, [waiting, steps.length])
  const back = useCallback(() => {
    setPlaying(false)
    setI((x) => Math.max(0, x - 1))
  }, [])
  const answer = useCallback((side: Side) => {
    if (!decisions.has(i) || answers.has(i)) return
    setAnswers((a) => new Map(a).set(i, side))
  }, [decisions, answers, i])

  // Autoplay: stops at the end and at every prediction.
  useEffect(() => {
    if (!playing) return
    if (i >= steps.length - 1 || waiting) {
      setPlaying(false)
      return
    }
    const id = setTimeout(() => setI((x) => Math.min(steps.length - 1, x + 1)), BASE_MS / speed)
    return () => clearTimeout(id)
  }, [playing, i, steps.length, speed, waiting])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, .cm-editor, [contenteditable]')) return
      if (e.key === 'ArrowRight') { e.preventDefault(); setPlaying(false); forward() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); back() }
      else if (e.key === ' ') { e.preventDefault(); setPlaying((p) => !p && i < steps.length - 1 && !waiting) }
      else if (e.key === '1') answer('left')
      else if (e.key === '2') answer('right')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [forward, back, answer, i, steps.length, waiting])

  // Hint: the nudge under the prediction flashes.
  useEffect(() => {
    if (!hint) return
    setShowHint(true)
    const id = setTimeout(() => setShowHint(false), 1600)
    return () => clearTimeout(id)
  }, [hint])

  const step = steps[Math.min(i, steps.length - 1)]
  const st = step.state as ArrayState
  const prevSt = i > 0 && steps[i - 1].state.kind === 'array' ? (steps[i - 1].state as ArrayState) : null
  const d = decisions.get(i)
  const given = answers.get(i)
  const code = javaOf(tracer.java)
  const file = `${pascal(tracer.title)}.java`
  const range = st.range
  const left = range ? Math.max(0, range[1] - range[0] + 1) : st.values.length
  const ptr = (k: number) => st.pointers?.filter((p) => p.index === k).map((p) => p.name) ?? []
  const mid = st.pointers?.find((p) => p.name === 'mid')?.index
  const pv = (name: string) => st.pointers?.find((p) => p.name === name)?.index
  const was = (name: string) => prevSt?.pointers?.find((p) => p.name === name)?.index

  const vars: { name: string; value: string; before?: string }[] = [
    ...(target !== undefined ? [{ name: 'target', value: String(target) }] : []),
    ...['lo', 'hi', 'mid'].filter((n) => pv(n) !== undefined).map((n) => {
      const before = was(n)
      return { name: n, value: String(pv(n)), before: before !== undefined && before !== pv(n) ? String(before) : undefined }
    }),
    ...(mid !== undefined ? [{ name: 'a[mid]', value: String(st.values[mid]) }] : []),
    ...Object.entries(step.counters ?? {}).map(([k, v]) => ({ name: k, value: String(v) })),
  ]

  const apply = (random = false) => {
    setInputError('')
    const lim = tracer.limits
    const lo = lim.minValue ?? 0
    const hi = lim.maxValue ?? 99
    let array: number[]
    if (random) {
      const len = 5 + Math.floor(Math.random() * Math.max(1, (lim.maxLength ?? 8) - 4))
      array = Array.from({ length: len }, () => lo + Math.floor(Math.random() * (hi - lo + 1)))
    } else {
      const parts = draft.array.split(/[\s,]+/).filter(Boolean)
      array = parts.map(Number)
      if (!parts.length || array.some((x) => !Number.isInteger(x))) return setInputError('Type whole numbers separated by commas.')
    }
    if (array.length > (lim.maxLength ?? 12)) return setInputError(`At most ${lim.maxLength} numbers, so every step fits on screen.`)
    if (array.some((x) => x < lo || x > hi)) return setInputError(`Numbers from ${lo} to ${hi} here.`)
    const tg = random ? (Math.random() < 0.7 ? array[Math.floor(Math.random() * array.length)] : lo + Math.floor(Math.random() * (hi - lo + 1))) : Number(draft.target)
    if (!Number.isInteger(tg)) return setInputError('The target must be a whole number.')
    const sorted = [...array].sort((a, b) => a - b)
    setDraft({ array: sorted.join(', '), target: String(tg) })
    setCur({ array: sorted, target: tg })
  }
  // The playground opens with this algorithm as a runnable program, on the same input.
  const toPlayground = () => {
    try {
      window.sessionStorage.setItem('learn:playground', tracer.check(cur).main)
    } catch {}
    navigate(`/learn/${slug}/playground`)
  }

  return (
    <>
      <Line value={steps.length > 1 ? i / (steps.length - 1) : 1} />
      <div className="tw-body tw-watch">
        <section className="tw-watch-left" aria-live="polite">
          <div className="tw-watch-meta">
            <small>Step {i + 1} of {steps.length}</small>
            <span className="tw-mini-bar" aria-hidden="true">
              {steps.map((_, k) => <i key={k} className={k < i ? 'done' : k === i ? 'now' : ''} />)}
            </span>
          </div>
          <h2>{titleOf(steps, i, target)}</h2>
          <p className="tw-watch-text">{step.text}</p>
          {i === 0 && intro.length > 0 && <Blocks blocks={intro} topic={t.id} send={send} />}

          {d && (
            <div className={`tw-predict ${given ? (given === d.side ? 'right' : 'wrong') : ''}`}>
              <small>Your turn · predict</small>
              <b>a[{d.mid}] = {d.v} is {d.v > (target ?? 0) ? 'bigger' : 'smaller'} than {target}. Which part do we keep?</b>
              <div className="tw-predict-opts">
                {(['left', 'right'] as Side[]).map((side, k) => {
                  const lo = side === 'left' ? d.lo : d.mid + 1
                  const hi = side === 'left' ? d.mid - 1 : d.hi
                  return (
                    <button key={side} onClick={() => answer(side)} disabled={Boolean(given)} className={given ? (side === d.side ? 'correct' : side === given ? 'picked' : '') : ''}>
                      <span className="tw-key">{k + 1}</span>
                      <span>{side === 'left' ? 'Left part' : 'Right part'}</span>
                      <code>{lo > hi ? 'nothing left' : lo === hi ? `index ${lo}` : `indices ${lo}–${hi}`}</code>
                    </button>
                  )
                })}
              </div>
              {given ? (
                <p className="tw-predict-why"><b>{given === d.side ? 'Right.' : 'Not quite.'}</b> {steps[i + 1]?.text}</p>
              ) : (
                <p className={`tw-predict-hint ${showHint ? 'flash' : ''}`}><BulbIcon />The list is sorted. Where must {d.v > (target ?? 0) ? 'smaller' : 'bigger'} numbers be?</p>
              )}
              {given && <button className="tw-predict-go" onClick={forward}>Continue<StepForwardIcon /></button>}
            </div>
          )}

          {extra.length > 0 && (
            <details className="tw-acc">
              <summary>More animations</summary>
              {extra.map((b, k) => (b.t === 'viz' ? <VizPlayer key={k} viz={b.viz} input={b.input as Input | undefined} caption={b.caption} /> : null))}
            </details>
          )}
          {(t.steps.logic ?? []).filter((b): b is Extract<Block, { t: 'tip' }> => b.t === 'tip' && /^why/i.test(b.title ?? '')).map((b) => (
            <details key={b.title} className="tw-acc">
              <summary>{b.title}?</summary>
              <p>{b.text}</p>
            </details>
          ))}
          {dryrun.length > 0 && (
            <details className="tw-acc">
              <summary>Do it on paper: the dry run</summary>
              <Blocks blocks={dryrun} topic={t.id} send={send} />
            </details>
          )}
        </section>

        <section className="tw-watch-right">
          <div className="tw-stage-card">
            <header>
              <span>Looking for <b className="tw-chip">{target}</b> in a sorted array of {st.values.length}</span>
              <ul className="tw-legend">
                <li className="mid">mid</li>
                <li className="open">still possible</li>
                <li className="out">ruled out</li>
              </ul>
            </header>
            <div className="tw-cells-wrap">
              <ol className="tw-cells" style={{ '--n': st.values.length } as React.CSSProperties}>
                {st.values.map((v, k) => {
                  const out = range ? k < range[0] || k > range[1] : false
                  const found = st.marks?.[k] === 'found'
                  const names = ptr(k)
                  return (
                    <li key={k} className={`${out ? 'out' : ''} ${found ? 'found' : k === mid ? 'mid' : ''}`}>
                      {range && k === range[0] && !out && <span className="tw-bracket" style={{ '--w': left } as React.CSSProperties}><small>search space · {left} left</small></span>}
                      <b>{v}</b>
                      <small className="tw-idx">{k}</small>
                      <em className={names.includes('mid') ? 'mid' : ''}>{names.length ? <>▲<br />{names.join(' ')}</> : ''}</em>
                    </li>
                  )
                })}
              </ol>
            </div>
            <div className={`tw-say ${waiting ? 'ask' : ''}`}>
              <span className="tw-say-ico" aria-hidden="true">{waiting ? '?' : '›'}</span>
              {waiting && d ? (
                <>
                  <span>Compare <b>a[mid] = {d.v}</b> with <b>target = {target}</b></span>
                  <small>Answer on the left to continue</small>
                </>
              ) : (
                <span className="lc-viz-say">{step.text}</span>
              )}
            </div>
          </div>

          <div className="tw-controls" role="group" aria-label="Animation controls">
            <button className="tw-ctl" onClick={() => { setPlaying(false); setI(0) }} disabled={i === 0} aria-label="Back to the start" title="Back to the start"><RestartIcon /></button>
            <button className="tw-ctl" onClick={back} disabled={i === 0} aria-label="Previous step" title="Previous step (←)"><StepBackIcon /></button>
            <button className="tw-ctl play" onClick={() => setPlaying((p) => !p && i < steps.length - 1 && !waiting)} disabled={waiting || i >= steps.length - 1} aria-label={playing ? 'Pause' : 'Play'} title="Play or pause (Space)">{playing ? <PauseIcon /> : <PlayIcon />}</button>
            <button className="tw-ctl" onClick={() => { setPlaying(false); forward() }} disabled={waiting || i >= steps.length - 1} aria-label="Next step" title="Next step (→)"><StepForwardIcon /></button>
            <span className="tw-segs" aria-hidden="true">{steps.map((_, k) => <i key={k} className={k < i ? 'done' : k === i ? 'now' : ''} />)}</span>
            <span className="tw-count">{i + 1} / {steps.length}</span>
            <button className="tw-ctl speed" onClick={() => setSpeed((x) => SPEEDS[(SPEEDS.indexOf(x) + 1) % SPEEDS.length])} aria-label={`Speed ${speed}×`} title="Speed">{speed}×</button>
          </div>
          <div className="tw-own">
            <button onClick={() => setOwn((o) => !o)} aria-expanded={own}>{own ? 'Hide your own numbers' : 'Try your own numbers'}</button>
            {reached && <span className="tw-own-done">You’ve watched it to the end.</span>}
          </div>
          {own && (
            <form className="lc-viz-input tw-own-form" onSubmit={(e) => { e.preventDefault(); apply() }}>
              <label className="grow">Array <input value={draft.array} onChange={(e) => setDraft({ ...draft, array: e.target.value })} aria-label="The array, comma separated" /></label>
              <label>Target <input value={draft.target} onChange={(e) => setDraft({ ...draft, target: e.target.value })} inputMode="numeric" aria-label="Target" /></label>
              <button className="btn sm" type="submit">Run it</button>
              <button className="btn sm" type="button" onClick={() => apply(true)}>Random</button>
              {inputError && <span className="lc-viz-err" role="alert">{inputError}</span>}
              <span className="lc-viz-note">Your numbers are sorted first: binary search needs sorted input.</span>
            </form>
          )}

          <div className="tw-code-row">
            <div className="tw-code">
              <header>
                <span><b>{file}</b> · line {step.line} is running</span>
                <button onClick={toPlayground}>Open in playground<ExternalIcon /></button>
              </header>
              <div className="lc-viz-code"><JavaEditor value={code} readOnly activeLine={step.line} label={`${tracer.title} in Java`} /></div>
            </div>
            <div className="tw-vars" aria-label="Variables">
              <h3>Variables</h3>
              <dl>
                {vars.map((v) => (
                  <div key={v.name}>
                    <dt>{v.name}</dt>
                    <dd className={v.before !== undefined ? 'changed' : ''}>{v.before !== undefined && <s>{v.before}</s>}{v.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
