'use client'

/**
 * Design it (design courses): the topic's exercise, done for real. Write your
 * design in the box (kept in this browser), then open the checklist of what a
 * strong answer covers and tick what yours does. Ticking enough of it finishes
 * the stage. It's a self-check, so it asks for honesty, not perfection: the
 * point is seeing what you missed before an interviewer does. The checklist
 * comes from the server when you ask to check your design.
 */
import { useEffect, useMemo, useState } from 'react'

import { checklistOf } from '@/components/learn/useCourse'
import { BulbIcon, CheckIcon } from '@/components/Icons'

import { Foot, Line, store } from './shared'
import type { StageProps } from './shared'

const TEMPLATE = `Requirements
-

Estimates
-

API
-

Data model
-

High-level design
-

Deep dive and trade-offs
- `

const wordCount = (s: string) => (s.replace(/^[A-Za-z -]+$/gm, '').match(/[A-Za-z0-9][\w'’-]*/g) ?? []).length

export default function DesignStage(props: StageProps) {
  const { t, slug, hint, prev, next, go, complete, done } = props
  const ex = t.design!
  const key = `learn:${slug}:${t.id}:design`
  const [text, setText] = useState('')
  const [hints, setHints] = useState(0)
  const [checking, setChecking] = useState(false)
  const [ticked, setTicked] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState(false)
  const [checklist, setChecklist] = useState<string[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const pass = ex.pass ?? 0.7
  const size = ex.checklistSize
  const need = Math.ceil(size * pass)

  useEffect(() => {
    setText(store.get(`${key}:text`) ?? TEMPLATE)
    setHints(Number(store.get(`${key}:hints`) ?? 0))
    const saved = store.get(`${key}:ticked`)
    if (saved) {
      try {
        setTicked(new Set(JSON.parse(saved) as number[]))
        setChecking(true)
      } catch {}
    }
  }, [key])

  const openHint = () => {
    const n = Math.min(ex.hints?.length ?? 0, hints + 1)
    setHints(n)
    store.set(`${key}:hints`, String(n))
  }
  // The checklist, once you're checking.
  useEffect(() => {
    if (!checking || checklist) return
    let live = true
    setLoadError(null)
    checklistOf(slug, t.id).then((r) => live && setChecklist(r.checklist), (e: Error) => live && setLoadError(e.message))
    return () => {
      live = false
    }
  }, [checking, checklist, slug, t.id])
  useEffect(() => {
    if (hint) openHint()
    // Only when Hint is pressed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hint])

  const words = useMemo(() => wordCount(text), [text])
  const enough = words >= 60
  const edit = (v: string) => {
    setText(v)
    store.set(`${key}:text`, v)
  }
  const toggle = (i: number) => {
    const n = new Set(ticked)
    if (n.has(i)) n.delete(i)
    else n.add(i)
    setTicked(n)
    store.set(`${key}:ticked`, JSON.stringify([...n]))
  }
  const ok = ticked.size >= need
  const finished = done('write')
  const finish = async () => {
    setBusy(true)
    try {
      await complete('write')
    } finally {
      setBusy(false)
    }
    if (next) go(next.id)
  }

  return (
    <>
      <Line value={finished ? 1 : checking ? ticked.size / size : Math.min(1, words / 60) * 0.5} />
      <div className="tw-body tw-code-stage tw-design">
        <section className="tw-brief">
          <small className="tw-eyebrow">Design it</small>
          <h2>Design it yourself</h2>
          <p className="tw-design-prompt">{ex.prompt}</p>
          <aside className="lc-tip key">
            <span className="lc-tip-ico" aria-hidden="true"><BulbIcon /></span>
            <div>
              <b>How to work</b>
              <p>Say what you assume, size it with rough numbers, then draw the boxes and the path of one request. Name a trade-off for every choice. Then open the checklist.</p>
            </div>
          </aside>
          {(ex.hints?.length ?? 0) > 0 && (
            <div className="tw-hints">
              <h3>Stuck? Hints open one at a time</h3>
              {ex.hints!.slice(0, hints).map((h, i) => (
                <div key={i} className={`tw-hint ${i === hints - 1 ? 'latest' : ''}`}><b>Hint {i + 1}</b><p>{h}</p></div>
              ))}
              {hints < ex.hints!.length && <button className="tw-hint-next" onClick={openHint}>Hint {hints + 1}<span aria-hidden="true">+</span></button>}
            </div>
          )}
        </section>

        <section className="tw-design-work" aria-label="Your design">
          <header className="tw-design-head">
            <b>Your design</b>
            <small>{words} word{words === 1 ? '' : 's'} · saved in this browser</small>
            <button className="tw-btn" onClick={() => { if (window.confirm('Clear your design and start from the outline?')) edit(TEMPLATE) }}>Start over</button>
          </header>
          <textarea
            className="tw-design-text"
            value={text}
            onChange={(e) => edit(e.target.value)}
            spellCheck
            aria-label="Write your design"
          />
          {!checking ? (
            <div className="tw-design-gate">
              <p>{enough ? 'Ready? Compare your design with what a strong answer covers.' : `Write at least 60 words of design first (${words} so far). Notes and bullet points are fine.`}</p>
              <button className="tw-btn primary" onClick={() => setChecking(true)} disabled={!enough}>Check it against the checklist</button>
            </div>
          ) : (
            <div className="tw-design-check" aria-live="polite">
              <div className="tw-design-check-head">
                <b>What a strong answer covers</b>
                <span className={`tw-pill ${ok ? 'ok' : 'bad'}`}>{ticked.size} of {size}</span>
              </div>
              <p className="tw-note">Tick only what your design actually covers. Anything you missed is the thing to practise.</p>
              {!checklist && <p className="tw-note" role="status">{loadError ? `Couldn’t load the checklist: ${loadError}` : 'Loading the checklist…'}</p>}
              <ol>
                {(checklist ?? []).map((c, i) => (
                  <li key={i}>
                    <label className={ticked.has(i) ? 'on' : ''}>
                      <input type="checkbox" checked={ticked.has(i)} onChange={() => toggle(i)} />
                      <span className="tw-design-box" aria-hidden="true">{ticked.has(i) && <CheckIcon />}</span>
                      <span>{c}</span>
                    </label>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      </div>
      <Foot
        back={prev ? { label: prev.label, onClick: () => go(prev.id) } : undefined}
        text={finished ? 'Design checked. On to the quiz.' : checking ? (ok ? 'Enough covered. Note what you missed, then go on.' : `Cover at least ${need} of ${size} points to go on`) : 'Write your design, then check it'}
        next={next ? { label: `Next: ${next.label}`, onClick: () => void finish(), disabled: !(ok || finished), busy } : undefined}
      />
    </>
  )
}
