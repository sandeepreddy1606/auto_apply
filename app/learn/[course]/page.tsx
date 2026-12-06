'use client'

/**
 * A course's home: where you are and what to do next (from your actual
 * results), today's goal and streak, progress, strong and weak concepts, and
 * the whole curriculum, part by part, with each topic's state.
 */
import { use, useState } from 'react'

import { useActiveTime, useLearn } from '@/components/learn/useLearn'
import { ArrowRightIcon, BookIcon, CheckIcon, ChevronLeft, ChevronRight, CodeIcon, SparkIcon, TargetIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { ERROR_HELP } from '@/lib/learn/harness'
import { courseCounts, curriculumIds, findLearnCourse, topicsOf } from '@/lib/learn'
import type { LearnCourse } from '@/lib/learn'
import type { LearnSummary } from '@/components/learn/useLearn'

const STATUS: Record<string, string> = { new: 'Not started', learning: 'In progress', mastered: 'Mastered', review: 'Review due' }
const DIFFS = ['beginner', 'easy', 'medium', 'hard', 'advanced'] as const
const mins = (ms: number) => Math.round(ms / 60_000)
const hours = (ms: number) => (ms >= 3_600_000 ? `${(ms / 3_600_000).toFixed(1)} h` : `${mins(ms)} min`)

export default function LearnHome({ params }: { params: Promise<{ course: string }> }) {
  const { course: slug } = use(params)
  const course = findLearnCourse(slug)
  const navigate = useNavigate()
  const { summary, error } = useLearn(slug)
  useActiveTime(slug)
  if (!course) {
    return (
      <div className="lh wide">
        <h1>Course not found</h1>
        <button className="btn" onClick={() => navigate('/courses')}>All courses</button>
      </div>
    )
  }
  const counts = courseCounts(course)
  const s = summary
  const go = (topic?: string, problem?: string) => topic && navigate(problem ? `/learn/${slug}/${topic}/${problem}` : `/learn/${slug}/${topic}`)
  const main = s?.recommendations.find((r) => r.kind !== 'weak' && r.kind !== 'review') ?? s?.recommendations[0]

  return (
    <div className="lh wide">
      <header className="lh-head">
        <button className="lh-back" onClick={() => navigate('/courses')} aria-label="All courses"><ChevronLeft /></button>
        <div>
          <h1>{course.title}</h1>
          <p>{course.description}</p>
        </div>
        <button className="btn" onClick={() => navigate(`/learn/${slug}/playground`)}><CodeIcon />Java playground</button>
      </header>
      {error && <p className="lh-error" role="alert">Couldn’t load your progress: {error}</p>}

      <div className="lh-top">
        <section className="lh-continue" aria-labelledby="cont-h">
          <span className="lh-eyebrow">{main?.kind === 'continue' ? 'Continue' : main?.kind === 'prerequisite' ? 'Before the next topic' : main?.kind === 'done' ? 'All caught up' : 'Up next'}</span>
          <h2 id="cont-h">{s ? main?.title.replace(/^(Continue|Start|Next|First|Review|Practise|Revisit): /, '') : '…'}</h2>
          <p>{main?.reason}</p>
          {main?.topicId && (
            <button className="btn hero-btn" onClick={() => go(main.topicId, main.problemId)}>
              {main.kind === 'continue' ? 'Continue' : 'Start'}<ArrowRightIcon />
            </button>
          )}
          {s && (
            <div className="lh-bar" role="progressbar" aria-label="Topics mastered" aria-valuemin={0} aria-valuemax={counts.topics} aria-valuenow={s.stats.mastered}>
              <i style={{ width: `${(s.stats.mastered / Math.max(1, counts.topics)) * 100}%` }} />
              <span>{s.stats.mastered} of {counts.topics} topics mastered · {counts.written} written so far</span>
            </div>
          )}
        </section>
        <Today s={s} go={go} />
      </div>

      {s && (
        <section className="lh-stats" aria-label="Your progress">
          <Stat label="Topics mastered" value={String(s.stats.mastered)} sub={`${s.stats.inProgress} in progress`} />
          <Stat label="Problems solved" value={String(s.stats.solved)} sub={<DiffBars by={s.stats.solvedByDifficulty} />} />
          <Stat label="Accuracy" value={s.stats.accuracy == null ? '–' : `${Math.round(s.stats.accuracy * 100)}%`} sub={`over ${s.stats.attempts} answers and submissions`} />
          <Stat label="Time learning" value={hours(s.stats.activeMs)} sub={<WeekBars days={s.stats.last7} />} />
        </section>
      )}

      {s && (
        <div className="lh-cols">
          <section className="lh-card" aria-labelledby="rec-h">
            <h2 id="rec-h">Recommended for you</h2>
            <ul className="lh-recs">
              {s.recommendations.map((r, i) => (
                <li key={i}>
                  <button onClick={() => go(r.topicId, r.problemId)} disabled={!r.topicId}>
                    <span className={`lh-rec-kind ${r.kind}`}>{r.kind === 'weak' ? 'Strengthen' : r.kind === 'review' ? 'Review' : r.kind === 'prerequisite' ? 'Prerequisite' : r.kind === 'continue' ? 'Continue' : r.kind === 'done' ? 'Done' : 'Next'}</span>
                    <span className="lh-rec-text"><b>{r.title}</b><small>{r.reason}</small></span>
                    {r.topicId && <ChevronRight />}
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section className="lh-card" aria-labelledby="sk-h">
            <h2 id="sk-h">Strong and weak spots</h2>
            {!s.skills.weak.length && !s.skills.strong.length && !s.errors.length ? (
              <p className="lh-empty">Answer a few checks and solve a few problems: what you’re strong and weak at shows up here, from your actual results.</p>
            ) : (
              <>
                {s.skills.weak.map((k) => <SkillRow key={k.concept} k={k} tone="weak" />)}
                {s.skills.strong.map((k) => <SkillRow key={k.concept} k={k} tone="strong" />)}
                {s.errors.map((e) => (
                  <p key={e.kind} className="lh-err-row"><b>{e.kind.replace('java.lang.', '').replace('java.util.', '')}</b> in {e.count} recent submissions. {ERROR_HELP[e.kind] ?? (e.kind === 'wrong-answer' ? 'Test edge cases (empty input, one element, the largest values) before submitting.' : '')}</p>
                ))}
              </>
            )}
            {s.badges.length > 0 && (
              <ul className="lh-badges" aria-label="Badges">
                {s.badges.map((b) => <li key={b.id} title={b.detail}><SparkIcon />{b.title}</li>)}
              </ul>
            )}
          </section>
        </div>
      )}

      <Curriculum course={course} s={s} go={go} />
    </div>
  )
}

function Today({ s, go }: { s: LearnSummary | null; go: (t?: string, p?: string) => void }) {
  if (!s) return <section className="lh-today skel" aria-hidden="true" />
  const goal = s.stats.goalMin
  const today = mins(s.stats.todayMs)
  const pct = Math.min(1, today / goal)
  const due = s.recommendations.filter((r) => r.kind === 'review')
  return (
    <section className="lh-today" aria-labelledby="today-h">
      <h2 id="today-h">Today</h2>
      <div className="lh-goal">
        <svg viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="15.5" className="track" />
          <circle cx="18" cy="18" r="15.5" className="fill" style={{ strokeDasharray: `${pct * 97.4} 97.4` }} />
        </svg>
        <div>
          <b>{today} / {goal} min</b>
          <small>{pct >= 1 ? 'Daily goal reached.' : 'Daily goal'}</small>
        </div>
        <div className="lh-streak"><b>{s.stats.streak}</b><small>day streak{s.stats.longestStreak > s.stats.streak ? ` · best ${s.stats.longestStreak}` : ''}</small></div>
      </div>
      {s.daily ? (
        <button className="lh-daily" onClick={() => go(s.daily!.topic, s.daily!.id)}>
          <TargetIcon />
          <span><small>Daily problem · {s.daily.difficulty}</small><b>{s.daily.title}</b></span>
          <ChevronRight />
        </button>
      ) : (
        <p className="lh-daily-none"><TargetIcon />Your daily problem appears once you’ve started a topic.</p>
      )}
      {due.length > 0 && (
        <button className="lh-due" onClick={() => go(due[0].topicId)}>
          <BookIcon /><span><b>{due.length} review{due.length === 1 ? '' : 's'} due</b><small>{due[0].title.replace('Review: ', '')}</small></span><ChevronRight />
        </button>
      )}
    </section>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub: React.ReactNode }) {
  return (
    <div className="lh-stat">
      <span>{label}</span>
      <b>{value}</b>
      <div className="lh-stat-sub">{sub}</div>
    </div>
  )
}

function DiffBars({ by }: { by: Record<string, number> }) {
  return (
    <span className="lh-diffs">
      {DIFFS.map((d) => <span key={d} className={`lh-diff ${d}`} title={`${d}: ${by[d] ?? 0}`}>{by[d] ?? 0}<small>{d[0].toUpperCase()}</small></span>)}
    </span>
  )
}

function WeekBars({ days }: { days: { day: string; ms: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.ms))
  return (
    <span className="lh-week" aria-label="The last 7 days">
      {days.map((d) => (
        <span key={d.day} title={`${d.day}: ${mins(d.ms)} min`}>
          <i style={{ height: `${Math.max(6, (d.ms / max) * 100)}%` }} className={d.ms ? 'on' : ''} />
          <small>{new Date(`${d.day}T12:00:00`).toLocaleDateString(undefined, { weekday: 'narrow' })}</small>
        </span>
      ))}
    </span>
  )
}

function SkillRow({ k, tone }: { k: { concept: string; score: number; n: number }; tone: 'weak' | 'strong' }) {
  return (
    <div className={`lh-skill ${tone}`}>
      <span>{k.concept.replace(/-/g, ' ')}</span>
      <i><em style={{ width: `${Math.round(k.score * 100)}%` }} /></i>
      <b>{Math.round(k.score * 100)}%</b>
    </div>
  )
}

function Curriculum({ course, s, go }: { course: LearnCourse; s: LearnSummary | null; go: (t?: string) => void }) {
  const written = new Set(topicsOf(course).map((r) => r.topic.id))
  const titles = curriculumIds(course)
  const [open, setOpen] = useState<Set<string>>(() => new Set(course.parts.flatMap((p) => p.modules.filter((m) => m.topics.length).map((m) => m.id))))
  const flip = (id: string) => setOpen((o) => {
    const n = new Set(o)
    if (n.has(id)) n.delete(id)
    else n.add(id)
    return n
  })
  let moduleNo = 0
  return (
    <section className="lh-map" aria-labelledby="map-h">
      <div className="lh-map-head">
        <h2 id="map-h">The curriculum</h2>
        <p>{titles.size} topics in {course.parts.reduce((n, p) => n + p.modules.length, 0)} modules, from your first Java program to interview-level problem solving. Each topic builds on the ones before it.</p>
      </div>
      {course.parts.map((part, pi) => (
        <div key={part.id} className="lh-part">
          <h3><span>Part {pi + 1}</span>{part.title}</h3>
          <ol className="lh-modules">
            {part.modules.map((m) => {
              moduleNo++
              const all = [...m.topics.map((t) => ({ id: t.id, title: t.title, minutes: t.minutes })), ...(m.planned ?? []).filter((p) => !written.has(p.id)).map((p) => ({ id: p.id, title: p.title, minutes: 0 }))]
              const mastered = m.topics.filter((t) => s?.topics[t.id]?.mastered).length
              const isOpen = open.has(m.id)
              return (
                <li key={m.id} className={`lh-module ${m.topics.length ? '' : 'soon'}`}>
                  <button className="lh-module-head" onClick={() => flip(m.id)} aria-expanded={isOpen}>
                    <span className="lh-module-no">{String(moduleNo).padStart(2, '0')}</span>
                    <span className="lh-module-text"><b>{m.title}</b><small>{m.goal}</small></span>
                    <span className="lh-module-count">{m.topics.length ? `${mastered}/${all.length}` : 'Coming soon'}</span>
                    <ChevronRight className={isOpen ? 'open' : ''} />
                  </button>
                  {isOpen && (
                    <ol className="lh-topics">
                      {all.map((t) => {
                        const st = s?.topics[t.id]
                        const ready = written.has(t.id)
                        return (
                          <li key={t.id}>
                            <button onClick={() => ready && go(t.id)} disabled={!ready} className={`lh-topic ${st?.status ?? (ready ? 'new' : 'planned')}`}>
                              <span className="lh-topic-dot" aria-hidden="true">{st?.mastered ? <CheckIcon /> : null}</span>
                              <span className="lh-topic-title">{t.title}</span>
                              <span className="lh-topic-state">{ready ? (st ? STATUS[st.status] : 'Not started') : 'Coming soon'}{ready && t.minutes ? ` · ${t.minutes} min` : ''}</span>
                            </button>
                          </li>
                        )
                      })}
                    </ol>
                  )}
                </li>
              )
            })}
          </ol>
        </div>
      ))}
    </section>
  )
}
