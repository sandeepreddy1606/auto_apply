'use client'

/**
 * Courses home: the topic to pick up (or, for a new learner, the one to start
 * with) beside this week's study days and a weekly goal; then every course as
 * a card you can filter by status; and, before anything is started, the order
 * to take the courses in. The month calendar opens from "Activity history".
 *
 * All three courses are interactive (/learn); their outlines come from the
 * server (/api/learn/courses). Study days recorded by the old reading-only
 * courses still count toward streaks and the history.
 */
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import StudyCalendar from '@/components/courses/StudyCalendar'
import { useCourseProgress } from '@/components/courses/useCourseProgress'
import { ArrowRightIcon, BookIcon, CheckIcon, ClockIcon, CodeIcon, LayersIcon, XIcon } from '@/components/Icons'
import { useCourses } from '@/components/learn/useCourse'
import { useLearn } from '@/components/learn/useLearn'
import type { LearnSummary } from '@/components/learn/useLearn'
import { useNavigate } from '@/components/Navigation'
import { localDay, longestStreak, streakOf } from '@/lib/courses'
import { courseCounts, topicsOf } from '@/lib/learn'
import type { TopicRef as Ref } from '@/lib/learn'
import type { CourseOutline as LearnCourse, TopicHead } from '@/lib/learn/public'

type TopicRef = Ref<TopicHead>
/** The order to take them in: patterns first, Java as a deep-dive, design last. */
const PY_SLUG = 'python-patterns'
const JAVA_SLUG = 'dsa-java'
const SD_SLUG = 'system-design'
const PATH = [PY_SLUG, JAVA_SLUG, SD_SLUG]
/** Topics without a length estimate: about 20 minutes each. */
const MIN_PER_TOPIC = 20

const GOAL_KEY = 'courses.weeklyGoal'
const DEFAULT_GOAL = 5
const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

type Tab = 'all' | 'progress' | 'new'
type Tone = 'rust' | 'java' | 'green'
type Nav = ReturnType<typeof useNavigate>

interface Entry { course: LearnCourse; s: LearnSummary | null }

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const modulesOf = (c: LearnCourse) => c.parts.flatMap((p) => p.modules)
const startedIn = (s: LearnSummary | null) => Boolean(s && (s.recent.length || s.stats.solved || s.stats.mastered))
const isDone = (s: LearnSummary | null, id: string) => s?.topics[id]?.mastered ?? false
/** When the learner last opened anything in this course (ISO), or ''. */
const lastSeen = (s: LearnSummary | null) => Object.values(s?.rows ?? {}).reduce((m, r) => (r.lastSeenAt && r.lastSeenAt > m ? r.lastSeenAt : m), '')

/** The topic the course recommends next, else its first topic. */
function hereIn(c: LearnCourse, s: LearnSummary | null): TopicRef | undefined {
  const refs = topicsOf(c)
  const rec = s?.recommendations.find((r) => r.kind === 'continue' || r.kind === 'next' || r.kind === 'prerequisite')
  return (rec?.topicId ? refs.find((r) => r.topic.id === rec.topicId) : undefined) ?? refs.find((r) => !isDone(s, r.topic.id))
}

const topicMeta = (c: LearnCourse, t: TopicRef['topic']) =>
  t.problems.length ? `${t.minutes} min · ${plural(t.problems.length, 'problem')}` : t.shape.design ? `${t.minutes} min · design exercise` : `${t.minutes} min`

/** The course to resume: the one opened most recently, else the first unfinished one on the path. */
function resumePoint(entries: Entry[]) {
  const open = entries.filter((e) => startedIn(e.s) && hereIn(e.course, e.s)).sort((a, b) => (lastSeen(a.s) < lastSeen(b.s) ? 1 : -1))
  const pick = open[0] ?? entries.find((e) => hereIn(e.course, e.s))
  if (!pick) return null
  return { ...pick, ref: hereIn(pick.course, pick.s)!, started: startedIn(pick.s) }
}

/** Monday to Sunday of the current week, as YYYY-MM-DD. */
function thisWeek(now = new Date()) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
    return { day: localDay(d), date: d.getDate() }
  })
}

/** Every study day across the courses (and the old reading-only courses), items summed. */
function mergeDays(...all: (Record<string, number> | undefined)[]) {
  const out: Record<string, number> = {}
  for (const days of all) for (const [d, n] of Object.entries(days ?? {})) out[d] = (out[d] ?? 0) + n
  return out
}

function useWeeklyGoal() {
  const [goal, setGoal] = useState(DEFAULT_GOAL)
  useEffect(() => {
    try {
      const n = Number(window.localStorage.getItem(GOAL_KEY))
      if (n >= 1 && n <= 7) setGoal(n)
    } catch {}
  }, [])
  const save = (n: number) => {
    setGoal(n)
    try {
      window.localStorage.setItem(GOAL_KEY, String(n))
    } catch {}
  }
  return [goal, save] as const
}

export default function CoursesPage() {
  const navigate = useNavigate()
  const { progress } = useCourseProgress()
  const { courses, error } = useCourses()
  const py = useLearn(PY_SLUG)
  const java = useLearn(JAVA_SLUG)
  const sd = useLearn(SD_SLUG)
  const bySlug: Record<string, LearnSummary | null> = { [PY_SLUG]: py.summary, [JAVA_SLUG]: java.summary, [SD_SLUG]: sd.summary }
  // Loaded once every course answered (a failed one counts as empty, not as loading forever).
  const ready = courses !== null && progress !== null && [py, java, sd].every((l) => l.summary || l.error)
  // In path order; any other course after them.
  const ordered = [...(courses ?? [])].sort((a, b) => (PATH.indexOf(a.slug) + 1 || 99) - (PATH.indexOf(b.slug) + 1 || 99))
  const entries: Entry[] = ordered.map((course) => ({ course, s: bySlug[course.slug] ?? null }))
  const PY = ordered.find((c) => c.slug === PY_SLUG)
  const JAVA = ordered.find((c) => c.slug === JAVA_SLUG)
  const SD = ordered.find((c) => c.slug === SD_SLUG)
  const [goal, setGoal] = useWeeklyGoal()
  const [tab, setTab] = useState<Tab>('all')
  const history = useRef<HTMLDialogElement>(null)
  const pathRef = useRef<HTMLElement>(null)

  const days = mergeDays(progress?.days, py.summary?.days, java.summary?.days, sd.summary?.days)
  const today = localDay()
  const week = thisWeek()
  const sessions = week.filter((d) => days[d.day]).length
  const resume = ready ? resumePoint(entries) : null

  const cards = entries.map((e) => cardOf(e, navigate))
  const anyStarted = cards.some((c) => c.started)
  const recommend = ready && !anyStarted && PY ? PY.slug : null
  const inProgress = cards.filter((c) => c.started).length
  const shown = cards.filter((c) => (tab === 'all' ? true : tab === 'progress' ? c.started : !c.started))

  return (
    <div className="learn wide cx">
      <div className="cx-head">
        <div>
          <h1>Courses</h1>
          <p>Coding and system design prep, one topic and one practice set at a time.</p>
        </div>
        <GoalPill sessions={sessions} goal={goal} setGoal={setGoal} />
      </div>

      <div className="cx-top">
        <Hero ready={ready} resume={resume} onPath={() => pathRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })} />
        <WeekPanel days={days} today={today} week={week} ready={ready} entries={entries} sessions={sessions} goal={goal} onHistory={() => history.current?.showModal()} />
      </div>
      {error && <p className="cx-empty" role="alert">Couldn’t load the courses: {error}</p>}

      <section aria-labelledby="cx-courses-h">
        <div className="cx-sec-head">
          <div>
            <h2 id="cx-courses-h">Your courses</h2>
            <p>{anyStarted ? `${inProgress} in progress · ${cards.length - inProgress} not started` : `${cards.length} courses · pick one to start, you can switch any time`}</p>
          </div>
          <div className="cx-tabs" role="tablist" aria-label="Filter courses">
            {([['all', 'All', cards.length], ['progress', 'In progress', inProgress], ['new', 'Not started', cards.length - inProgress]] as const).map(([id, label, n]) => (
              <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
                {label}<em>{n}</em>
              </button>
            ))}
          </div>
        </div>
        {shown.length ? (
          <div className="cx-grid">{shown.map((c) => <CourseCard key={c.key} c={c} ready={ready} reco={c.key === recommend} />)}</div>
        ) : (
          <p className="cx-empty">{tab === 'progress' ? 'Nothing in progress yet. Pick a course under All to start.' : 'You’ve started every course.'}</p>
        )}
      </section>

      {ready && !anyStarted && PY && JAVA && SD && (
        <section className="cx-path" ref={pathRef} aria-labelledby="cx-path-h">
          <div>
            <h3 id="cx-path-h">Not sure where to begin?</h3>
            <p>Follow this order. Each topic ends with a quiz, so you always know whether it stuck.</p>
          </div>
          <ol className="cx-steps">
            <li className="cur"><button onClick={() => navigate(`/learn/${PY.slug}/${topicsOf(PY)[0].topic.id}`)}><span className="cx-n">1</span><b>{topicsOf(PY)[0].topic.title}</b><span>{PY.short} · Module 1</span></button></li>
            <li><button onClick={() => navigate(`/learn/${PY.slug}`)}><span className="cx-n">2</span><b>The coding patterns</b><span>{PY.short} · Modules 2–{modulesOf(PY).length}</span></button></li>
            <li><button onClick={() => navigate(`/learn/${JAVA.slug}`)}><span className="cx-n">3</span><b>Java DSA in depth</b><span>Optional deep-dive</span></button></li>
            <li><button onClick={() => navigate(`/learn/${SD.slug}`)}><span className="cx-n">4</span><b>System design</b><span>After 1+ years of work</span></button></li>
          </ol>
        </section>
      )}

      <dialog ref={history} className="cx-dialog" aria-labelledby="cx-hist-h" onClick={(e) => { if (e.target === history.current) history.current?.close() }}>
        <div className="cx-dialog-head">
          <h2 id="cx-hist-h">Activity history</h2>
          <button className="icon-btn sm" onClick={() => history.current?.close()} aria-label="Close"><XIcon /></button>
        </div>
        <StudyCalendar days={days} ready={ready} />
      </dialog>
    </div>
  )
}

// ---------- header ----------

function GoalPill({ sessions, goal, setGoal }: { sessions: number; goal: number; setGoal: (n: number) => void }) {
  const [editing, setEditing] = useState(false)
  return (
    <div className="cx-goal">
      <span className="cx-goal-dot"><Ring value={sessions / goal} size={22} /></span>
      {editing ? (
        <label>
          Goal:{' '}
          <select value={goal} onChange={(e) => setGoal(Number(e.target.value))} autoFocus>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{plural(n, 'session')}</option>)}
          </select>{' '}
          a week
        </label>
      ) : sessions ? (
        <span><b>{sessions}/{goal}</b> sessions this week</span>
      ) : (
        <span>Goal: <b>{plural(goal, 'session')}</b> a week</span>
      )}
      <button className="cx-goal-edit" onClick={() => setEditing((v) => !v)}>{editing ? 'Done' : 'Edit'}</button>
    </div>
  )
}

// ---------- hero ----------

function Hero({ ready, resume, onPath }: { ready: boolean; resume: ReturnType<typeof resumePoint>; onPath: () => void }) {
  const navigate = useNavigate()
  if (!ready) {
    return <section className="cx-hero" aria-busy="true"><div className="hero-skel" aria-hidden="true" /></section>
  }
  if (!resume) {
    return (
      <section className="cx-hero solo" aria-labelledby="cx-hero-h">
        <div className="cx-hero-main">
          <p className="cx-eyebrow"><StarIcon />Every topic done</p>
          <h2 id="cx-hero-h">You finished every topic.</h2>
          <p className="cx-desc">Go back over the problems you needed a hint for, and redo the design exercises against the clock.</p>
        </div>
      </section>
    )
  }

  const { course, s, ref, started } = resume
  const all = topicsOf(course)
  const modules = modulesOf(course)
  const mi = modules.indexOf(ref.module)
  const t = ref.topic
  const open = () => navigate(`/learn/${course.slug}/${t.id}`)

  // The topic before (when resuming), this one, and what follows.
  const from = started ? Math.max(0, ref.index - 1) : ref.index
  const ahead = all.slice(from, from + 3)
  const sameModule = ahead.every((r) => r.module === ref.module)

  const solved = new Set(s?.solved ?? [])
  const practiceDone = t.problems.filter((p) => solved.has(p.id)).length
  const moduleDone = ref.module.topics.filter((x) => isDone(s, x.id)).length
  const bar = t.problems.length ? practiceDone / t.problems.length : moduleDone / ref.module.topics.length

  return (
    <section className="cx-hero" aria-labelledby="cx-hero-h">
      <div className="cx-hero-main">
        {started ? (
          <p className="cx-eyebrow"><PlayFill />Pick up where you left off</p>
        ) : (
          <p className="cx-eyebrow"><StarIcon />Start here · Recommended first topic</p>
        )}
        <h2 id="cx-hero-h">{t.title}</h2>
        <p className="cx-desc">{t.summary}</p>
        <div className="cx-crumbs">
          <span>{course.title}</span>
          <span>{started ? `Module ${mi + 1} · ${ref.module.title}` : `Module ${mi + 1} · Topic ${ref.index + 1} of ${all.length}`}</span>
          <span><ClockIcon />{t.minutes} min</span>
        </div>
        <div className="cx-btns">
          <button className="cx-btn primary" onClick={open}>{started ? 'Resume topic' : 'Start topic'}<ArrowRightIcon /></button>
          <button className="cx-btn ghost-d" onClick={() => navigate(`/learn/${course.slug}`)}>{started ? 'View syllabus' : 'Preview syllabus'}</button>
        </div>
        <div className="cx-rp">
          {started ? (
            <>
              <div className="cx-rp-bar" role="progressbar" aria-label="This topic" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(bar * 100)}><i style={{ width: `${bar * 100}%` }} /></div>
              <small>
                {t.problems.length
                  ? `${practiceDone} of ${plural(t.problems.length, 'problem')} solved in this topic`
                  : `${moduleDone} of ${plural(ref.module.topics.length, 'topic')} done in this module`}
              </small>
            </>
          ) : (
            <small>No setup needed: {course.lang === 'design' ? 'read, walk through an example, then sketch a design.' : 'read, watch it run, then solve problems right in the browser.'}</small>
          )}
        </div>
      </div>

      <div className="cx-upnext">
        <h4>{started ? (sameModule ? 'This module' : 'Your path') : 'Then you’ll learn'}</h4>
        <ol>
          {ahead.map((r) => {
            const done = isDone(s, r.topic.id)
            const cur = r.index === ref.index
            return (
              <li key={r.topic.id} className={`cx-step ${done ? 'done' : ''} ${cur ? 'cur' : ''}`}>
                <button onClick={() => navigate(`/learn/${course.slug}/${r.topic.id}`)}>
                  <span className="cx-ck">{done ? <CheckIcon /> : cur && started ? <i className="cx-dot" /> : r.index - from + 1}</span>
                  <span>
                    <b>{r.topic.title}</b>
                    <span>{done ? `${r.topic.minutes} min` : `${topicMeta(course, r.topic)}${cur ? (started ? ' · in progress' : ' · start here') : ''}`}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        {started ? (
          <button className="cx-more" onClick={() => navigate(`/learn/${course.slug}`)}>See all {modules.length} modules<ArrowRightIcon /></button>
        ) : (
          <button className="cx-more" onClick={onPath}>See the full path<ArrowRightIcon /></button>
        )}
      </div>
    </section>
  )
}

// ---------- this week ----------

/** Everything there is to do across the courses. */
function totalsOf(entries: Entry[]) {
  const courses = entries.map((e) => e.course)
  return {
    topics: courses.reduce((n, c) => n + courseCounts(c).written, 0),
    problems: courses.filter((c) => c.lang !== 'design').reduce((n, c) => n + courseCounts(c).problems, 0),
    designs: courses.reduce((n, c) => n + topicsOf(c).filter((r) => r.topic.shape.design).length, 0),
  }
}

function WeekPanel({ days, today, week, ready, entries, sessions, goal, onHistory }: {
  days: Record<string, number>; today: string; week: { day: string; date: number }[]; ready: boolean
  entries: Entry[]; sessions: number; goal: number; onHistory: () => void
}) {
  const streak = streakOf(days, today)
  const best = longestStreak(days)
  const mastered = entries.reduce((n, e) => n + (e.s?.stats.mastered ?? 0), 0)
  const solved = entries.reduce((n, e) => n + (e.course.lang === 'design' ? 0 : e.s?.stats.solved ?? 0), 0)
  const designs = entries.filter((e) => e.course.lang === 'design').reduce((n, e) => n + (e.s?.stats.mastered ?? 0), 0)
  const total = totalsOf(entries)
  const left = goal - sessions

  return (
    <section className="cx-week" aria-labelledby="cx-week-h">
      <h3 id="cx-week-h">This week <button onClick={onHistory}>Activity history<ArrowRightIcon /></button></h3>
      <div className="cx-streak">
        <div className="cx-flame">{streak ? <FlameFill /> : <FlameLine />}</div>
        <div>
          <b>{!ready ? '–' : streak ? plural(streak, 'day') : best ? 'No streak today' : 'No streak yet'}</b>
          <span>
            {!ready ? ' ' : streak
              ? `Best streak: ${plural(best, 'day')}. ${days[today] ? 'Done for today. Nice.' : 'Keep it going today.'}`
              : best ? `Best streak: ${plural(best, 'day')}. Finish one step today to start again.` : 'Finish one step today to start a streak.'}
          </span>
        </div>
      </div>
      <div className="cx-days">
        {week.map((d, i) => {
          const hit = Boolean(days[d.day])
          return (
            <div key={d.day} className={`cx-day ${hit ? 'hit' : ''} ${d.day === today ? 'now' : ''} ${d.day > today ? 'future' : ''}`} title={`${d.day}: ${hit ? `${days[d.day]} finished` : 'no study'}`}>
              {WEEK[i]}
              <i>{hit ? <CheckIcon /> : d.date}</i>
            </div>
          )
        })}
      </div>
      <div className="cx-wk-goal">
        <Ring value={sessions / goal} />
        <p>
          {sessions ? (
            <><b>{sessions} of {plural(goal, 'session')}</b> this week. {left > 0 ? `${left === 1 ? 'One' : left} more to hit your goal.` : 'Goal met. Nice work.'}</>
          ) : (
            <><b>Weekly goal: {plural(goal, 'session')}.</b> A session is a day you study for a minute or more, or solve something.</>
          )}
        </p>
      </div>
      <div className="cx-totals">
        <div>Topics<b>{ready ? mastered : '–'}<small> /{ready ? total.topics : '–'}</small></b></div>
        <div>Problems<b>{ready ? solved : '–'}<small> /{ready ? total.problems : '–'}</small></b></div>
        <div>Designs<b>{ready ? designs : '–'}<small> /{ready ? total.designs : '–'}</small></b></div>
      </div>
    </section>
  )
}

// ---------- course cards ----------

interface CardInfo {
  key: string
  tone: Tone
  icon: ReactNode
  tag: string
  title: string
  desc: string
  meta: [ReactNode, string][]
  done: number
  total: number
  unit: string
  started: boolean
  loaded: boolean
  next: { where: string; title: string; meta: string; go: () => void } | null
  go: () => void
  syllabus: () => void
  level: string
}

/** What each course's card says in one line, and how it looks. */
const LOOK: Record<string, { tone: Tone; icon: ReactNode; tag: string; desc: string; third: (c: LearnCourse) => string }> = {
  'python-patterns': {
    tone: 'rust', icon: <CodeIcon />, tag: 'Python · Interactive',
    desc: 'The patterns behind most coding interview questions, solved in Python in your browser.',
    third: (c) => plural(courseCounts(c).problems, 'problem'),
  },
  'dsa-java': {
    tone: 'java', icon: <JavaCup />, tag: 'Java · Interactive',
    desc: 'From your first Java program to interview-level problem solving, in the browser.',
    third: (c) => plural(courseCounts(c).problems, 'problem'),
  },
  'system-design': {
    tone: 'green', icon: <LayersIcon />, tag: 'Design · Exercises',
    desc: 'Design systems that scale, and explain the trade-offs out loud.',
    third: (c) => plural(topicsOf(c).filter((r) => r.topic.shape.design).length, 'design exercise'),
  },
}

/** A course added later, without a look of its own yet. */
const PLAIN: (typeof LOOK)[string] = { tone: 'java', icon: <BookIcon />, tag: 'Interactive', desc: '', third: (c) => plural(courseCounts(c).problems, 'problem') }

function cardOf({ course: c, s }: Entry, navigate: Nav): CardInfo {
  const look = LOOK[c.slug] ?? { ...PLAIN, desc: c.description }
  const counts = courseCounts(c)
  const refs = topicsOf(c)
  const here = hereIn(c, s)
  const modules = modulesOf(c)
  const minutes = refs.reduce((n, r) => n + (r.topic.minutes || MIN_PER_TOPIC), 0)
  const syllabus = () => navigate(`/learn/${c.slug}`)
  const go = here ? () => navigate(`/learn/${c.slug}/${here.topic.id}`) : syllabus
  return {
    key: c.slug,
    tone: look.tone,
    icon: look.icon,
    tag: look.tag,
    title: c.title,
    desc: look.desc,
    meta: [
      [<LayersIcon key="m" />, plural(counts.modules, 'module')],
      [<BookIcon key="t" />, plural(counts.topics, 'topic')],
      [<CodeIcon key="e" />, look.third(c)],
      [<ClockIcon key="h" />, `~${Math.round(minutes / 60)} h`],
    ],
    done: s?.stats.mastered ?? 0,
    total: counts.topics,
    unit: 'topics',
    started: startedIn(s),
    loaded: s !== null,
    next: here ? { where: `Module ${modules.indexOf(here.module) + 1} · ${here.module.title}`, title: here.topic.title, meta: topicMeta(c, here.topic), go } : null,
    go,
    syllabus,
    level: c.level,
  }
}

function CourseCard({ c, ready, reco }: { c: CardInfo; ready: boolean; reco: boolean }) {
  const pct = c.total ? Math.round((c.done / c.total) * 100) : 0
  const loaded = ready && c.loaded
  return (
    <article className={`cx-card ${c.tone} ${reco ? 'reco' : ''}`}>
      {reco && <span className="cx-tag-reco"><StarIcon />Recommended start</span>}
      <div className="cx-c-top">
        <span className="cx-ico" aria-hidden="true">{c.icon}</span>
        <span className="cx-pill">{c.tag}</span>
      </div>
      <h3><button onClick={c.syllabus}>{c.title}</button></h3>
      <p className="cx-d">{c.desc}</p>
      <div className="cx-meta">{c.meta.map(([icon, text]) => <span key={text}>{icon}{text}</span>)}</div>
      <div className="cx-prog">
        <div className="cx-prog-row">
          <b>{!loaded ? '–' : c.done ? `${c.done} of ${c.total} ${c.unit}` : c.started ? `0 of ${c.total} ${c.unit}` : 'Not started yet'}</b>
          <span>{loaded ? `${pct}%` : '–'}</span>
        </div>
        <div className="cx-bar" role="progressbar" aria-label={`${c.title}: ${c.unit} completed`} aria-valuemin={0} aria-valuemax={c.total} aria-valuenow={c.done}>
          <i style={{ width: `${pct}%` }} />
        </div>
      </div>
      {c.next ? (
        <button className="cx-next" onClick={c.next.go}>
          <span className="cx-play" aria-hidden="true"><PlayFill /></span>
          <span>
            <small>{c.started ? 'Up next' : 'First topic'} · {c.next.where}</small>
            <b>{c.next.title}</b>
            <span>{c.next.meta}</span>
          </span>
        </button>
      ) : (
        <p className="cx-next done">Every topic done. Revisit the problems you needed a hint for.</p>
      )}
      <div className="cx-c-foot">
        <button className="cx-btn solid" onClick={c.go}>{c.started ? 'Continue' : 'Start course'}<ArrowRightIcon /></button>
        <button className="cx-btn line" onClick={c.syllabus}>Syllabus</button>
      </div>
      <p className="cx-level">{c.level}</p>
    </article>
  )
}

// ---------- small pieces ----------

function Ring({ value, size = 46 }: { value: number; size?: number }) {
  const r = (size - 6) / 2
  const c = 2 * Math.PI * r
  const f = Math.max(0, Math.min(1, value))
  return (
    <svg className="cx-ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} className="track" />
      {f > 0 && <circle cx={size / 2} cy={size / 2} r={r} className="fill" strokeDasharray={`${c * f} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
    </svg>
  )
}

const PlayFill = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>
)
const StarIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" /></svg>
)
const FlameFill = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2s5 4.5 5 10a5 5 0 01-10 0c0-2.4 1.3-4 2.5-5 .1 2 1 3 2 3.5C11 8 12 5 12 2z" /></svg>
)
const FlameLine = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 2s5 4.5 5 10a5 5 0 01-10 0c0-2.4 1.3-4 2.5-5 .1 2 1 3 2 3.5C11 8 12 5 12 2z" /></svg>
)
function JavaCup() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 18h10a3 3 0 000-6H6zM6 12V6h8a3 3 0 010 6M18 15h2" /></svg>
}
