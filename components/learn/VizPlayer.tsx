'use client'

/**
 * Plays a visualisation (lib/learn/viz): the picture, the Java beside it with
 * the running line highlighted, and a sentence for every step. Play, pause,
 * step back and forward, change the speed, reset, and try your own input.
 * Keyboard: Space plays or pauses, ← and → step (when the player has focus).
 * With reduced motion, steps change without animating.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type { ArrayState, CallsState, Mark, VizState, VizStep } from '@/lib/learn/viz'
import { javaOf } from '@/lib/learn/viz'
import { TRACERS } from '@/lib/learn/viz/tracers'

import { PauseIcon, PlayIcon, RestartIcon, StepBackIcon, StepForwardIcon } from '@/components/Icons'

import JavaEditor from './JavaEditor'

const SPEEDS = [0.5, 1, 2, 4]
const BASE_MS = 1100
const BARS = new Set(['bubble-sort', 'selection-sort', 'insertion-sort', 'merge-sort', 'quick-sort', 'radix-sort'])

type Input = { array?: number[]; target?: number; n?: number }

export default function VizPlayer({ viz, input, caption }: { viz: string; input?: Input; caption?: string }) {
  const tracer = TRACERS[viz]
  const initial = useMemo<Input>(() => ({ ...(tracer?.defaults ?? {}), ...(input ?? {}) }), [tracer, input])
  const [cur, setCur] = useState<Input>(initial)
  const [draft, setDraft] = useState(() => ({ array: (initial.array ?? []).join(', '), target: String(initial.target ?? ''), n: String(initial.n ?? '') }))
  const [inputError, setInputError] = useState('')
  const steps = useMemo<VizStep[]>(() => (tracer ? tracer.trace(cur) : []), [tracer, cur])
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setI(0)
    setPlaying(false)
  }, [steps])

  useEffect(() => {
    if (!playing) return
    if (i >= steps.length - 1) {
      setPlaying(false)
      return
    }
    timer.current = setTimeout(() => setI((x) => Math.min(steps.length - 1, x + 1)), BASE_MS / speed)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [playing, i, steps.length, speed])

  const back = useCallback(() => {
    setPlaying(false)
    setI((x) => Math.max(0, x - 1))
  }, [])
  const forward = useCallback(() => {
    setPlaying(false)
    setI((x) => Math.min(steps.length - 1, x + 1))
  }, [steps.length])

  if (!tracer) return <p className="lc-missing">This animation isn’t available yet.</p>
  const step = steps[Math.min(i, steps.length - 1)]
  const code = javaOf(tracer.java)

  const apply = (random = false) => {
    setInputError('')
    const lim = tracer.limits
    if (tracer.input === 'number') {
      const n = random ? 1 + Math.floor(Math.random() * (lim.maxN ?? 6)) : Number(draft.n)
      if (!Number.isInteger(n) || n < 0 || n > (lim.maxN ?? 10)) return setInputError(`Use a whole number from 0 to ${lim.maxN ?? 10}.`)
      setDraft((d) => ({ ...d, n: String(n) }))
      return setCur({ n })
    }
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
    let target = cur.target
    if (tracer.input === 'array-target') {
      target = random ? (Math.random() < 0.7 ? array[Math.floor(Math.random() * array.length)] : lo + Math.floor(Math.random() * (hi - lo + 1))) : Number(draft.target)
      if (!Number.isInteger(target)) return setInputError('The target must be a whole number.')
    }
    setDraft({ array: array.join(', '), target: String(target ?? ''), n: draft.n })
    setCur({ array, target })
  }

  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input, select, .lc-code')) return
    if (e.key === ' ') {
      e.preventDefault()
      setPlaying((p) => !p && i < steps.length - 1)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      forward()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      back()
    }
  }

  return (
    <figure className="lc-viz" tabIndex={0} onKeyDown={onKey} aria-label={`${tracer.title}: interactive animation`}>
      <div className="lc-viz-grid">
        <div className="lc-viz-stage">
          <div className="lc-viz-picture" aria-hidden="true">
            <Picture state={step.state} bars={BARS.has(viz)} />
          </div>
          <p className="lc-viz-say" aria-live="polite">{step.text}</p>
          <div className="lc-viz-meta">
            <span>Step {i + 1} of {steps.length}</span>
            {Object.entries(step.counters ?? {}).map(([k, v]) => <span key={k}>{k}: <b>{v}</b></span>)}
          </div>
          <div className="lc-viz-controls" role="group" aria-label="Animation controls">
            <button className="lc-vbtn" onClick={() => { setPlaying(false); setI(0) }} disabled={i === 0} aria-label="Back to the start" title="Reset"><RestartIcon /></button>
            <button className="lc-vbtn" onClick={back} disabled={i === 0} aria-label="Previous step" title="Previous step (←)"><StepBackIcon /></button>
            <button className="lc-vbtn play" onClick={() => setPlaying((p) => !p && i < steps.length - 1)} aria-label={playing ? 'Pause' : 'Play'} title="Play or pause (Space)">
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button className="lc-vbtn" onClick={forward} disabled={i >= steps.length - 1} aria-label="Next step" title="Next step (→)"><StepForwardIcon /></button>
            <label className="lc-speed">
              <span>Speed</span>
              <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
              </select>
            </label>
          </div>
          <form className="lc-viz-input" onSubmit={(e) => { e.preventDefault(); apply() }}>
            {tracer.input === 'number' ? (
              <label>n <input value={draft.n} onChange={(e) => setDraft({ ...draft, n: e.target.value })} inputMode="numeric" aria-label="n" /></label>
            ) : (
              <label className="grow">Array <input value={draft.array} onChange={(e) => setDraft({ ...draft, array: e.target.value })} aria-label="The array, comma separated" /></label>
            )}
            {tracer.input === 'array-target' && <label>Target <input value={draft.target} onChange={(e) => setDraft({ ...draft, target: e.target.value })} inputMode="numeric" aria-label="Target" /></label>}
            <button className="btn sm" type="submit">Run it</button>
            <button className="btn sm" type="button" onClick={() => apply(true)}>Random</button>
            {inputError && <span className="lc-viz-err" role="alert">{inputError}</span>}
            {viz === 'binary-search' && <span className="lc-viz-note">Your numbers are sorted first: binary search needs sorted input.</span>}
          </form>
        </div>
        <div className="lc-viz-code">
          <JavaEditor value={code} readOnly activeLine={step.line} label={`${tracer.title} in Java`} />
        </div>
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}

const MARK_LABEL: Record<Mark, string> = {
  compare: 'comparing', swap: 'swapped', sorted: 'in place', found: 'found', out: 'ruled out', pivot: 'pivot', active: 'current', min: 'smallest so far', write: 'written',
}

function Picture({ state, bars }: { state: VizState; bars: boolean }) {
  if (state.kind === 'calls') return <Calls s={state} />
  return <ArrayPicture s={state} bars={bars} />
}

function ArrayPicture({ s, bars }: { s: ArrayState; bars: boolean }) {
  const max = Math.max(1, ...s.values.map((v) => Math.abs(v)))
  const ptr = (k: number, list?: { name: string; index: number }[]) => (list ?? []).filter((p) => p.index === k).map((p) => p.name).join(' ')
  return (
    <div className="lc-arr-wrap">
      <ol className={`lc-arr ${bars ? 'bars' : ''}`} style={{ '--n': s.values.length } as React.CSSProperties}>
        {s.values.map((v, k) => {
          const m = s.marks?.[k]
          return (
            <li key={k} className={`lc-cell ${m ?? ''}`} title={m ? MARK_LABEL[m] : undefined}>
              {bars && <span className="lc-bar" style={{ height: `${12 + (Math.abs(v) / max) * 88}%` }} />}
              <b>{v}</b>
              <small>{k}</small>
              <i className="lc-ptr">{ptr(k, s.pointers)}</i>
            </li>
          )
        })}
      </ol>
      {s.aux && (
        <div className="lc-aux">
          <span className="lc-aux-label">{s.aux.label}</span>
          <ol className="lc-arr aux" style={{ '--n': s.aux.values.length } as React.CSSProperties}>
            {s.aux.values.map((v, k) => (
              <li key={k} className={`lc-cell ${s.aux!.marks?.[k] ?? ''} ${v === null ? 'empty' : ''}`}>
                <b>{v ?? ''}</b>
                <small>{k}</small>
                <i className="lc-ptr">{ptr(k, s.aux!.pointers)}</i>
              </li>
            ))}
          </ol>
        </div>
      )}
      <ul className="lc-legend">
        {[...new Set(Object.values(s.marks ?? {}))].map((m) => <li key={m} className={m}><i />{MARK_LABEL[m]}</li>)}
      </ul>
    </div>
  )
}

/** The recursion: every call as a tree (left), the call stack (right). */
function Calls({ s }: { s: CallsState }) {
  // Lay the tree out: leaves left to right, parents centred over their children.
  const kids = new Map<number | null, number[]>()
  for (const f of s.frames) kids.set(f.parent, [...(kids.get(f.parent) ?? []), f.id])
  const x = new Map<number, number>()
  let leaf = 0
  const place = (id: number): number => {
    const ch = kids.get(id) ?? []
    const v = ch.length ? ch.map(place).reduce((a, b) => a + b, 0) / ch.length : leaf++
    x.set(id, v)
    return v
  }
  for (const root of kids.get(null) ?? []) place(root)
  const W = Math.max(1, leaf)
  const depth = Math.max(0, ...s.frames.map((f) => f.depth))
  const cx = (id: number) => ((x.get(id) ?? 0) + 0.5) / W * 100
  const cy = (d: number) => 8 + (d / Math.max(1, depth)) * 78
  return (
    <div className="lc-calls">
      <svg className="lc-tree" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {s.frames.filter((f) => f.parent !== null).map((f) => (
          <line key={f.id} x1={cx(f.parent!)} y1={cy(f.depth - 1)} x2={cx(f.id)} y2={cy(f.depth)} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <div className="lc-tree-nodes">
        {s.frames.map((f) => (
          <span key={f.id} className={`lc-node ${f.state}`} style={{ left: `${cx(f.id)}%`, top: `${cy(f.depth)}%` }}>
            {f.label}{f.result !== undefined && <em> = {f.result}</em>}
          </span>
        ))}
      </div>
      <div className="lc-stack" aria-label="Call stack">
        <span className="lc-aux-label">Call stack</span>
        <ol>
          {[...s.stack].reverse().map((id, k) => (
            <li key={id} className={k === 0 ? 'top' : ''}>{s.frames[id].label}{k === 0 && <small> running</small>}</li>
          ))}
          {!s.stack.length && <li className="empty">empty</li>}
        </ol>
        {s.memo && (
          <>
            <span className="lc-aux-label">memo</span>
            <p className="lc-memo">{Object.keys(s.memo).length ? Object.entries(s.memo).map(([k, v]) => `${k}→${v}`).join('  ') : 'empty'}</p>
          </>
        )}
      </div>
    </div>
  )
}
