'use client'

/**
 * Quiz: the assessment, one question at a time. Each answer is final and
 * shows right away whether it's right and why (the server checks it: the
 * answers aren't in the page); at the end every answer goes to the server,
 * which grades the assessment and decides mastery. When the topic is due for
 * review, it asks three of the questions instead.
 */
import { useEffect, useMemo, useState } from 'react'

import { CheckIcon } from '@/components/Icons'
import { request } from '@/lib/api'
import type { PublicQuizItem, QuizAnswer } from '@/lib/learn/public'

import { Foot, Line } from './shared'
import type { StageProps } from './shared'

type Graded = { score: number; passed: boolean; results: { id: string; ok: boolean; why: string }[]; mastery?: { mastered: boolean; missing: string[] } }
type Checked = { ok: boolean; why: string; answer: QuizAnswer }

const LETTERS = 'ABCDEFGH'

export default function QuizStage(props: StageProps) {
  const { t, s, send, hint, prev, go, complete } = props
  const review = s?.topics[t.id]?.status === 'review'
  const [round, setRound] = useState(0)
  const items = useMemo<PublicQuizItem[]>(
    () => (review ? [...t.assessment.quiz].sort(() => Math.random() - 0.5).slice(0, 3) : t.assessment.quiz),
    // A new round reshuffles a review.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [review, t, round],
  )
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [graded, setGraded] = useState<Record<string, Checked>>({})
  const [checking, setChecking] = useState(false)
  const [draft, setDraft] = useState<unknown>(null)
  const [result, setResult] = useState<Graded | null>(null)
  const [busy, setBusy] = useState(false)
  const [nudge, setNudge] = useState(false)
  const q = items[idx]
  const answered = q ? q.id in graded : false
  const right = Object.values(graded).filter((g) => g.ok).length
  const last = idx === items.length - 1

  useEffect(() => {
    if (!q) return
    // Ordering items arrive shuffled.
    setDraft(q.kind === 'order' ? q.items : q.kind === 'multi' ? [] : q.kind === 'output' ? '' : null)
    setNudge(false)
  }, [q])
  useEffect(() => {
    if (hint) setNudge(true)
  }, [hint])

  const lock = async (a: unknown) => {
    if (!q || answered || checking) return
    setChecking(true)
    try {
      // Not recorded, so no need to reload progress (the assessment is recorded when it's handed in).
      const r = await request<Checked>(`/api/learn/${encodeURIComponent(props.slug)}/events`, { method: 'POST', body: JSON.stringify({ type: 'check', topic: t.id, item: q.id, answer: a }) })
      setAnswers((x) => ({ ...x, [q.id]: a }))
      setGraded((x) => ({ ...x, [q.id]: r }))
    } catch (e) {
      window.alert(`Couldn’t check that answer: ${(e as Error).message}`)
    } finally {
      setChecking(false)
    }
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

  const pick = (i: number) => (q.kind === 'choice' ? void lock(i) : setDraft((d: unknown) => {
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
  const g = graded[q.id]
  const ok = Boolean(g?.ok)
  const chosen = answers[q.id]

  return (
    <>
      <Line value={(idx + (answered ? 1 : 0)) / items.length} />
      <div className="tw-body tw-quiz">
        <div className="tw-qhead">
          <span>Question {idx + 1} of {items.length}</span>
          <span className="tw-qbars" aria-hidden="true">
            {items.map((x, i) => <i key={x.id} className={x.id in graded ? (graded[x.id].ok ? 'ok' : 'bad') : i === idx ? 'now' : ''} />)}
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
                const isAnswer = g ? (Array.isArray(g.answer) ? (g.answer as number[]).includes(i) : g.answer === i) : false
                const state = answered ? (mine && isAnswer ? 'right' : mine ? 'wrong' : isAnswer && !ok ? 'answer' : '') : mine ? 'on' : ''
                return (
                  <button key={i} className={state} onClick={() => pick(i)} disabled={answered || checking} role={q.kind === 'choice' ? 'radio' : 'checkbox'} aria-checked={Boolean(mine)}>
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
              <input value={answered ? String(chosen) : String(draft ?? '')} onChange={(e) => setDraft(e.target.value)} disabled={answered} spellCheck={false} autoComplete="off" onKeyDown={(e) => { if (e.key === 'Enter' && !answered && String(draft ?? '').trim()) { e.preventDefault(); void lock(draft) } }} />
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
            <button className="tw-btn primary tw-qcheck" onClick={() => void lock(draft)} disabled={checking || (q.kind === 'multi' ? !(draft as number[] | null)?.length : q.kind === 'output' ? !String(draft ?? '').trim() : false)}>{checking ? 'Checking…' : 'Check'}</button>
          )}

          {answered && (
            <div className={`tw-qwhy ${ok ? 'ok' : 'bad'}`} role="status">
              <b>{ok ? 'Correct.' : 'Not quite.'}</b>
              <p>{g?.why}</p>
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
