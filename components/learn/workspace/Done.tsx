'use client'

/**
 * A topic, finished: what you did (problems, first tries, the quiz), where it
 * leaves the module, today's goal and streak, and what to do next (the daily
 * problem, a missed problem, or the next topic). Before mastery it says what's
 * still missing instead.
 */
import { useMemo } from 'react'

import { ArrowRightIcon, CheckIcon, ChevronLeft, TargetIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { topicsOf } from '@/lib/learn'
import type { LModule } from '@/lib/learn'

import { DIFF_LABEL } from './shared'
import type { StageProps } from './shared'

const COLORS = ['#b4552e', '#e9a47f', '#7c9a5c', '#a9c487', '#d9a520', '#3c5d78']

function itemsOf(m: LModule) {
  const byId = new Map(m.topics.map((t) => [t.id, t]))
  const out = (m.planned ?? []).map((p) => ({ id: p.id, title: byId.get(p.id)?.title ?? p.title, written: byId.has(p.id) }))
  for (const t of m.topics) if (!out.some((x) => x.id === t.id)) out.push({ id: t.id, title: t.title, written: true })
  return out
}

export default function Done({ t, slug, course, s, go }: StageProps) {
  const navigate = useNavigate()
  const ref = topicsOf(course).find((r) => r.topic.id === t.id)!
  const m = s?.topics[t.id]
  const solvedSet = new Set(s?.solved ?? [])
  const solved = t.problems.filter((p) => solvedSet.has(p.id)).length
  const first = s?.firstTry?.[t.id] ?? 0
  const quiz = s?.rows[t.id]?.quizBest
  const items = itemsOf(ref.module)
  const mastered = items.filter((x) => s?.topics[x.id]?.mastered).length
  const missed = t.problems.filter((p) => !solvedSet.has(p.id))
  const refs = topicsOf(course)
  const nextTopic = refs[refs.findIndex((r) => r.topic.id === t.id) + 1]
  const nextPlanned = items[items.findIndex((x) => x.id === t.id) + 1]
  let goal = s?.stats.goalMin ?? 20
  try {
    const g = Number(JSON.parse(window.localStorage.getItem(`learn.dailyGoal.${slug}`) ?? 'null'))
    if (g > 0) goal = g
  } catch {}
  const today = Math.round((s?.stats.todayMs ?? 0) / 60_000)
  const confetti = useMemo(() => Array.from({ length: 42 }, (_, i) => ({
    left: Math.random() * 100, top: Math.random() * 30, rot: Math.random() * 360, delay: Math.random() * 0.6, color: COLORS[i % COLORS.length],
  })), [])

  if (!s) return <div className="td" aria-busy="true" />
  if (!m?.mastered) {
    return (
      <div className="td">
        <section className="td-card">
          <div className="td-head">
            <h1>{t.title}: not done yet</h1>
            <p>Mastery comes from what you’ve shown, not from reading. Here’s what’s left.</p>
          </div>
          <ul className="td-missing">{(m?.missing ?? ['Finish the stages']).map((x) => <li key={x}>{x}</li>)}</ul>
          <div className="td-links">
            <button onClick={() => navigate(`/learn/${slug}`)}><ChevronLeft />Back to course</button>
            <button className="td-go" onClick={() => go('read')}>Back to the topic<ArrowRightIcon /></button>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="td">
      <div className="td-confetti" aria-hidden="true">
        {confetti.map((c, i) => <i key={i} style={{ left: `${c.left}%`, top: `${c.top}%`, background: c.color, transform: `rotate(${c.rot}deg)`, animationDelay: `${c.delay}s` }} />)}
      </div>
      <section className="td-card" aria-labelledby="td-h">
        <div className="td-head">
          <span className="td-check" aria-hidden="true"><CheckIcon /></span>
          <h1 id="td-h">{t.title}: done</h1>
          <p>You can now {t.objectives[0] ? t.objectives[0][0].toLowerCase() + t.objectives[0].slice(1) : 'use it'}.</p>
        </div>
        <dl className="td-stats">
          <div><dd>{solved} / {t.problems.length}</dd><dt>problems solved</dt></div>
          <div><dd>{first} of {solved}</dd><dt>right on the first try</dt></div>
          <div><dd>{quiz == null ? '–' : `${Math.round(quiz * 100)}%`}</dd><dt>on the quiz</dt></div>
        </dl>
        <div className="td-module">
          <b>{ref.module.title}</b>
          <span className="td-segs" aria-hidden="true">{items.map((x) => <i key={x.id} className={s?.topics[x.id]?.mastered ? 'done' : ''} />)}</span>
          <span>{mastered} of {items.length} topics</span>
        </div>
        <p className={`td-goal ${today >= goal ? 'hit' : ''}`}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2s5 4.5 5 10a5 5 0 01-10 0c0-2.4 1.3-4 2.5-5 .1 2 1 3 2 3.5C11 8 12 5 12 2z" /></svg>
          {today >= goal ? <><b>Today’s goal hit: {today} of {goal} min.</b> Your streak is now {s?.stats.streak ?? 1} {s?.stats.streak === 1 ? 'day' : 'days'}.</> : <><b>{today} of {goal} min today.</b> Your streak: {s?.stats.streak ?? 0} {s?.stats.streak === 1 ? 'day' : 'days'}.</>}
        </p>
        <div className="td-next">
          <small>Up next</small>
          {s?.daily ? (
            <div className="td-next-card">
              <span className="td-ico"><TargetIcon /></span>
              <div>
                <b>Daily problem: {s.daily.title}</b>
                <span><em className={`td-diff ${s.daily.difficulty}`}>{DIFF_LABEL[s.daily.difficulty]}</em> · uses what you just learned</span>
              </div>
              <button className="td-go" onClick={() => navigate(`/learn/${slug}/${s.daily!.topic}/${s.daily!.id}`)}>Solve it now<ArrowRightIcon /></button>
            </div>
          ) : nextTopic ? (
            <div className="td-next-card">
              <span className="td-ico"><TargetIcon /></span>
              <div><b>Next topic: {nextTopic.topic.title}</b><span>{nextTopic.module.title} · about {nextTopic.topic.minutes} min</span></div>
              <button className="td-go" onClick={() => navigate(`/learn/${slug}/${nextTopic.topic.id}`)}>Start it<ArrowRightIcon /></button>
            </div>
          ) : null}
          <div className="td-links">
            <button onClick={() => navigate(`/learn/${slug}`)}><ChevronLeft />Back to course</button>
            {missed.length > 0 && <button onClick={() => go('test', missed[0].id)}>Review the {missed.length} problem{missed.length === 1 ? '' : 's'} you missed</button>}
            {m.due && <button onClick={() => go('quiz')}>Take the review</button>}
            {nextTopic && s?.daily ? (
              <button className="td-link-go" onClick={() => navigate(`/learn/${slug}/${nextTopic.topic.id}`)}>Or start: {nextTopic.topic.title}<ArrowRightIcon /></button>
            ) : !nextTopic && nextPlanned ? (
              <span className="td-soon">Next in {ref.module.title}: {nextPlanned.title} (being written)</span>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  )
}
