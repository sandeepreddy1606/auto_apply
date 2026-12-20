'use client'

/**
 * The topic start screen: what the topic is, what you'll be able to do, the
 * five short steps with their minutes, what it builds on, and one way in.
 * Opens for a topic you haven't started (and from ?step=intro).
 */
import { ArrowRightIcon, CheckIcon, ChevronLeft } from '@/components/Icons'
import { topicsOf } from '@/lib/learn'
import type { CourseLang } from '@/lib/learn'
import type { CourseOutline, ModuleOutline, PublicTopic as Topic } from '@/lib/learn/public'
import type { StageId } from '@/lib/learn/stages'

import { readMinutes, sectionsOf } from './ReadStage'
import type { StageProps } from './shared'

const WORDS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six']

/** Minutes per stage: Read from its words, Quiz from its questions, the rest shared out of the topic's estimate. */
export function stageMinutes(t: Topic, ids: StageId[], lang: CourseLang = 'java'): Record<string, number> {
  const read = ids.includes('read') ? readMinutes(sectionsOf(t, lang)) : 0
  const quiz = ids.includes('quiz') ? Math.max(2, Math.round(t.assessment.quiz.length * 0.8)) : 0
  const rest = Math.max(9, Math.round(t.minutes / 2) - read - quiz)
  const watch = ids.includes('watch') ? Math.max(3, Math.round(rest * 0.2)) : 0
  const write = ids.includes('write') ? Math.max(4, Math.round(rest * 0.28)) : 0
  const test = ids.includes('test') ? Math.max(5, rest - watch - write) : 0
  return { read, watch, write, test, quiz }
}

function stageNote(t: Topic, id: StageId, lang: CourseLang = 'java'): string {
  if (id === 'read') return lang === 'design' ? 'The idea and the trade-offs' : 'The idea, with pictures'
  if (id === 'watch') return lang === 'design' ? 'Follow a request through the system' : 'Step through it and predict each move'
  if (id === 'write') return lang === 'design' ? 'Design it yourself, then check it' : `Code it yourself in ${lang === 'python' ? 'Python' : 'Java'}`
  if (id === 'test') return `${t.problems.length} interview problem${t.problems.length === 1 ? '' : 's'}`
  return `${t.assessment.quiz.length} questions to lock it in`
}

/** Titles for topic ids, written or planned. */
function titleOf(course: CourseOutline, id: string): string | null {
  for (const p of course.parts) for (const m of p.modules) {
    const w = m.topics.find((x) => x.id === id)
    if (w) return w.title
    const pl = m.planned?.find((x) => x.id === id)
    if (pl) return pl.title
  }
  return null
}

function itemsOf(m: ModuleOutline) {
  const ids = (m.planned ?? []).map((p) => p.id)
  for (const t of m.topics) if (!ids.includes(t.id)) ids.push(t.id)
  return ids
}

export default function Intro({ t, course, s, go, done, leave, stages }: StageProps & { stages: { id: StageId; label: string }[] }) {
  const ref = topicsOf(course).find((r) => r.topic.id === t.id)!
  const order = itemsOf(ref.module)
  const n = order.indexOf(t.id) + 1
  const mins = stageMinutes(t, stages.map((x) => x.id), course.lang)
  const total = stages.reduce((a, x) => a + (mins[x.id] ?? 0), 0)
  const first = stages.find((x) => !done(x.id)) ?? stages[0]
  const started = stages.some((x) => done(x.id))
  const cta = started ? `Continue with ${first.label}` : `Start with ${first.label}`
  const uses = t.prerequisites.map((id) => ({ id, title: titleOf(course, id), mastered: Boolean(s?.topics[id]?.mastered) })).filter((x) => x.title)

  return (
    <div className="tw ti" data-stage="intro">
      <header className="tw-top ti-top">
        <button className="ti-back" onClick={leave} aria-label="Back to the course" title="Back to the course"><ChevronLeft /></button>
        <p className="tw-crumbs"><span>{course.title} /</span> <b>{ref.module.title}</b></p>
        <span className="ti-count">Topic {n} of {order.length}</span>
      </header>

      <div className="ti-body">
        <section className="ti-main" aria-labelledby="ti-h">
          <span className="ti-eyebrow">Topic {n} of {order.length} · {ref.module.title}</span>
          <h1 id="ti-h">{t.title}</h1>
          <p className="ti-lead">{t.summary}</p>

          {t.objectives.length > 0 && (
            <>
              <h2 className="ti-label">By the end you’ll be able to</h2>
              <ul className="ti-goals">
                {t.objectives.slice(0, 3).map((o) => <li key={o}><span aria-hidden="true"><CheckIcon /></span>{o}</li>)}
              </ul>
            </>
          )}

          <h2 className="ti-label">{WORDS[stages.length - 1] ?? stages.length} short steps · about {total} min · you can stop after any step</h2>
          <ol className="ti-steps">
            {stages.map((st, i) => {
              const d = done(st.id)
              return (
                <li key={st.id}>
                  <button className={`${st.id === first.id && !d ? 'next' : ''} ${d ? 'done' : ''}`} onClick={() => go(st.id)}>
                    <small>Step {i + 1}{d ? ' · done' : ''}</small>
                    <b>{st.label}</b>
                    <span>{stageNote(t, st.id, course.lang)}</span>
                    <em>{mins[st.id]} min</em>
                  </button>
                </li>
              )
            })}
          </ol>

          {uses.length > 0 && (
            <p className="ti-uses">
              <span>You’ll use:</span>
              {uses.map((u) => (
                <span key={u.id} className={`ti-chip ${u.mastered ? 'ok' : ''}`}>
                  {u.mastered && <CheckIcon />}{u.title}{u.mastered ? '' : ' (recommended)'}
                </span>
              ))}
            </p>
          )}

          <div className="ti-go">
            <button className="ti-cta" onClick={() => go(first.id)}>{cta}<ArrowRightIcon /></button>
            {stages.some((x) => x.id === 'quiz') && first.id !== 'quiz' && (
              <button className="ti-skip" onClick={() => go('quiz')}>Already know it? Jump to the quiz</button>
            )}
          </div>
        </section>

        <Preview t={t} />
      </div>

      <footer className="tw-foot ti-foot">
        <span />
        <p className="tw-foot-text">Your progress in this topic is saved after every step</p>
        <button className="tw-foot-next" onClick={() => go(first.id)}>{cta}<ArrowRightIcon /></button>
      </footer>
    </div>
  )
}

/**
 * The dark card: for a halving topic, the search narrowing row by row on 16
 * sorted items; for any topic, its one big fact.
 */
function Preview({ t }: { t: Topic }) {
  const halving = Object.values(t.steps).some((blocks) => blocks?.some((b) => b.t === 'halving'))
  const N = 16
  const target = 10
  const rows: { lo: number; hi: number; mid: number }[] = []
  if (halving) {
    let lo = 0
    let hi = N - 1
    while (lo <= hi) {
      const mid = lo + Math.floor((hi - lo) / 2)
      rows.push({ lo, hi, mid })
      if (mid === target) break
      if (mid < target) lo = mid + 1
      else hi = mid - 1
    }
  }
  const big = t.hook?.big ?? null
  const small = t.hook?.small ?? (t.takeaways[0] || t.summary)
  return (
    <aside className="ti-preview" aria-label="A preview">
      {halving && (
        <figure className="ti-rows">
          <figcaption>{N} sorted items · looking for the green one</figcaption>
          {rows.map((r, i) => (
            <div key={i} className="ti-row" style={{ animationDelay: `${0.25 + i * 0.45}s` }} aria-hidden="true">
              {Array.from({ length: N }, (_, k) => {
                const found = i === rows.length - 1 && k === target
                const cls = k === target ? (found || (k >= r.lo && k <= r.hi) ? 'goal' : 'out') : k === r.mid ? 'mid' : k >= r.lo && k <= r.hi ? 'in' : 'out'
                return <i key={k} className={i === rows.length - 1 && k !== target ? 'out' : cls} />
              })}
            </div>
          ))}
          <p>Found in {rows.length} checks. A linear search would have needed {target + 1}.</p>
        </figure>
      )}
      <div className="ti-hook">
        {big && <b>{big}</b>}
        <span className={big ? '' : 'solo'}>{small}</span>
      </div>
    </aside>
  )
}
