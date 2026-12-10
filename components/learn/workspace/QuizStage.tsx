'use client'

/**
 * Quiz: the assessment, one question at a time. Each answer is final and
 * shows right away whether it's right and why; at the end every answer goes
 * to the server, which grades the assessment and decides mastery. When the
 * topic is due for review, it asks three of the questions instead.
 */
import { useEffect, useMemo, useState } from 'react'

import { CheckIcon } from '@/components/Icons'
import type { QuizItem } from '@/lib/learn'

import { Foot, Line } from './shared'
import type { StageProps } from './shared'

type Graded = { score: number; passed: boolean; results: { id: string; ok: boolean; why: string }[]; mastery?: { mastered: boolean; missing: string[] } }

const norm = (s: string) => s.replace(/\r/g, '').split('\n').map((l) => l.trim()).join('\n').trim()
/** The same rule the server grades with (lib/learn/store), for the instant "Correct.". */
function isRight(q: QuizItem, a: unknown): boolean {
  switch (q.kind) {
    case 'choice': return Number(a) === q.answer
    case 'multi': return JSON.stringify([...new Set((a as number[]).map(Number))].sort()) === JSON.stringify([...q.answers].sort())
    case 'output': return typeof a === 'string' && norm(a) === norm(q.answer)
    case 'order': return Array.isArray(a) && a.length === q.items.length && a.every((x, i) => x === q.items[i])
  }
}
const LETTERS = 'ABCDEFGH'

/** A stable shuffle, so ordering questions never start solved. */
function shuffled<T>(items: T[], seed: string): T[] {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0
    const j = h % (i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  if (out.every((x, i) => x === items[i]) && out.length > 1) [out[0], out[1]] = [out[1], out[0]]
  return out
}

export default function QuizStage(props: StageProps) {
  const { t, s, send, hint, prev, go, complete } = props
  const review = s?.topics[t.id]?.status === 'review'
  const [round, setRound] = useState(0)
  const items = useMemo<QuizItem[]>(
    () => (review ? [...t.assessment.quiz].sort(() => Math.random() - 0.5).slice(0, 3) : t.assessment.quiz),
    // A new round reshuffles a review.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [review, t, round],
  )
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [graded, setGraded] = useState<Record<string, boolean>>({})
  const [draft, setDraft] = useState<unknown>(null)
  const [result, setResult] = useState<Graded | null>(null)
  const [busy, setBusy] = useState(false)
  const [nudge, setNudge] = useState(false)
  const q = items[idx]
  const answered = q ? q.id in graded : false
  const right = Object.values(graded).filter(Boolean).length
  const last = idx === items.length - 1

  useEffect(() => {
    if (!q) return
    setDraft(q.kind === 'order' ? shuffled(q.items, q.id) : q.kind === 'multi' ? [] : q.kind === 'output' ? '' : null)
    setNudge(false)
  }, [q])
  useEffect(() => {
    if (hint) setNudge(true)
  }, [hint])

  const lock = (a: unknown) => {
    if (!q || answered) return
    setAnswers((x) => ({ ...x, [q.id]: a }))
    setGraded((x) => ({ ...x, [q.id]: isRight(q, a) }))
  }
  const submit = async () => {
    setBusy(true)
    try {
      // The quiz step first, so the grading below decides mastery on everything.
      await complete('quiz')
      const r = await send<Graded>({ type: review ? 'review' : 'assessment', topic: t.id, answers })
      if (r.mastery?.mastered && r.passed) go('done')
      else setResult(r)
    } finally {
      setBusy(false)
    }
  }
  const advance = () => {
    if (!answered) return
    if (last) void submit()
    else setIdx((i) => i + 1)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || result) return
      if ((e.target as HTMLElement).closest('input, textarea, .cm-editor')) return
      if (answered) { e.preventDefault(); advance() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  const again = () => {
    setResult(null)
    setAnswers({})
    setGraded({})
    setIdx(0)
    setRound((n) => n + 1)
  }

  if (result) {
    return (
      <>
        <Line value={1} />
        <div className="tw-body tw-quiz">
          <section className={`tw-qcard tw-qresult ${result.passed ? 'ok' : ''}`} role="status">
            <small className="tw-eyebrow">{review ? 'Review' : 'Assessment'}</small>
            <h2>{Math.round(result.score * 100)}% · {result.passed ? 'Passed' : 'Not yet'}</h2>
            <p>{result.passed ? (review ? 'Still fresh. It comes back again later, further apart each time.' : 'You passed the quiz.') : `You need ${Math.round((t.assessment.pass ?? 0.8) * 100)}% to pass. Read the explanations, then take it again.`}</p>
            <ol className="tw-qlist">
              {items.map((x, i) => {
                const r = result.results.find((y) => y.id === x.id)
                return <li key={x.id} className={r?.ok ? 'ok' : 'bad'}><b>{i + 1}. {r?.ok ? 'Right' : 'Wrong'}</b> {x.prompt}<small>{r?.why}</small></li>
              })}
            </ol>
            {result.passed && result.mastery && !result.mastery.mastered && result.mastery.missing.length > 0 && (
              <div className="tw-missing">
                <b>To master this topic, you still need to:</b>
                <ul>{result.mastery.missing.map((m) => <li key={m}>{m}</li>)}</ul>
              </div>
            )}
            <div className="tw-qresult-act">
              <button className="tw-btn" onClick={again}>Take it again</button>
              {result.passed && <button className="tw-btn primary" onClick={() => go('done')}>See your summary</button>}
            </div>
          </section>
        </div>
        <Foot back={prev ? { label: prev.label, onClick: () => go(prev.id) } : undefined} text={result.passed ? 'Passed' : 'Take it again whenever you’re ready'} />
      </>
    )
  }
  if (!q) return null

  const pick = (i: number) => (q.kind === 'choice' ? lock(i) : setDraft((d: unknown) => {
    const set = new Set(d as number[])
    if (set.has(i)) set.delete(i)
    else set.add(i)
    return [...set]
  }))
  const move = (i: number, by: number) => setDraft((d: unknown) => {
    const arr = [...(d as string[])]
    const j = i + by
    if (j < 0 || j >= arr.length) return arr
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
    return arr
  })
  const ok = graded[q.id]
  const chosen = answers[q.id]

  return (
    <>
      <Line value={(idx + (answered ? 1 : 0)) / items.length} />
      <div className="tw-body tw-quiz">
        <div className="tw-qhead">
          <span>Question {idx + 1} of {items.length}</span>
          <span className="tw-qbars" aria-hidden="true">
            {items.map((x, i) => <i key={x.id} className={x.id in graded ? (graded[x.id] ? 'ok' : 'bad') : i === idx ? 'now' : ''} />)}
          </span>
          <span>{right} right so far</span>
        </div>
        <section className="tw-qcard" aria-labelledby="q-h">
          <h2 id="q-h">{q.prompt}</h2>
          {nudge && <p className="tw-qnudge">Think about: {q.concept.replace(/-/g, ' ')}</p>}
          {'code' in q && q.code && (
            <pre className="tw-qcode">{q.code.split('\n').map((l, i) => <span key={i}><em>{i + 1}</em>{l}{'\n'}</span>)}</pre>
          )}

          {(q.kind === 'choice' || q.kind === 'multi') && (
            <div className="tw-qopts" role={q.kind === 'choice' ? 'radiogroup' : 'group'}>
              {q.options.map((o, i) => {
                const mine = q.kind === 'choice' ? chosen === i : ((answered ? chosen : draft) as number[] | null)?.includes(i)
                const isAnswer = q.kind === 'choice' ? i === q.answer : q.answers.includes(i)
                const state = answered ? (mine && isAnswer ? 'right' : mine ? 'wrong' : isAnswer && !ok ? 'answer' : '') : mine ? 'on' : ''
                return (
                  <button key={i} className={state} onClick={() => pick(i)} disabled={answered} role={q.kind === 'choice' ? 'radio' : 'checkbox'} aria-checked={Boolean(mine)}>
                    <span className="tw-letter">{LETTERS[i]}</span>
                    <span className="tw-opt-text">{o}</span>
                    {answered && mine && <small>{isAnswer ? <><CheckIcon />Your answer</> : 'Your answer'}</small>}
                  </button>
                )
              })}
            </div>
          )}
          {q.kind === 'output' && (
            <label className="tw-qout">
              <span>Your answer</span>
              <input value={answered ? String(chosen) : String(draft ?? '')} onChange={(e) => setDraft(e.target.value)} disabled={answered} spellCheck={false} autoComplete="off" onKeyDown={(e) => { if (e.key === 'Enter' && !answered && String(draft ?? '').trim()) { e.preventDefault(); lock(draft) } }} />
            </label>
          )}
          {q.kind === 'order' && (
            <ol className="tw-qorder">
              {((answered ? chosen : draft) as string[] | null ?? []).map((x, i, arr) => (
                <li key={x}>
                  <code>{x}</code>
                  {!answered && (
                    <span>
                      <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move “${x}” up`}>↑</button>
                      <button onClick={() => move(i, 1)} disabled={i === arr.length - 1} aria-label={`Move “${x}” down`}>↓</button>
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )}
          {q.kind !== 'choice' && !answered && (
            <button className="tw-btn primary tw-qcheck" onClick={() => lock(draft)} disabled={q.kind === 'multi' ? !(draft as number[] | null)?.length : q.kind === 'output' ? !String(draft ?? '').trim() : false}>Check</button>
          )}

          {answered && (
            <div className={`tw-qwhy ${ok ? 'ok' : 'bad'}`} role="status">
              <b>{ok ? 'Correct.' : 'Not quite.'}</b>
              <p>{q.why}</p>
            </div>
          )}
        </section>
      </div>
      <Foot
        back={prev ? { label: prev.label, onClick: () => go(prev.id) } : undefined}
        text={answered ? 'Press Enter for the next question' : q.kind === 'choice' ? 'Pick an answer. It’s final, so think it through.' : 'Answer, then press Check'}
        next={{ label: last ? 'See your result' : 'Next question', onClick: advance, disabled: !answered, busy }}
      />
    </>
  )
}
