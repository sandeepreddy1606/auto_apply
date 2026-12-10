'use client'

/**
 * Courses home: the lesson to pick up (or, for a new learner, the one to start
 * with) beside this week's study days and a weekly goal; then every course as
 * a card you can filter by status; and, before anything is started, the order
 * to take the courses in. The month calendar opens from "Activity history".
 */
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import StudyCalendar from '@/components/courses/StudyCalendar'
import { doneIn, useCourseProgress } from '@/components/courses/useCourseProgress'
import { ArrowRightIcon, BookIcon, CheckIcon, ClockIcon, CodeIcon, LayersIcon, XIcon } from '@/components/Icons'
import { useLearn } from '@/components/learn/useLearn'
import type { LearnSummary } from '@/components/learn/useLearn'
import { useNavigate } from '@/components/Navigation'
import { COURSES, findCourse, lessonsOf, localDay, longestStreak, nextLesson, problemsOf, statsOf, streakOf } from '@/lib/courses'
import type { Course, CourseProgress, LessonRef } from '@/lib/courses'
import { courseCounts, LEARN_COURSES, topicsOf } from '@/lib/learn'
import type { LearnCourse } from '@/lib/learn'

const dsa = findCourse('dsa')!
const sd = findCourse('system-design')!
const JAVA = LEARN_COURSES[0]
const DSA_PROBLEMS = problemsOf(dsa).length
const TOTAL_LESSONS = COURSES.reduce((n, c) => n + statsOf(c).lessons, 0)
const TOTAL_EXERCISES = COURSES.reduce((n, c) => n + statsOf(c).exercises, 0)
/** Planned topics have no length yet; about 20 minutes each is the estimate. */
const MIN_PER_TOPIC = 20

const GOAL_KEY = 'courses.weeklyGoal'
const DEFAULT_GOAL = 5
const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

type Tab = 'all' | 'progress' | 'new'
type Tone = 'rust' | 'java' | 'green'

/** The course and lesson to resume: the most recently opened unfinished course, else the first unfinished. */
function resumePoint(p: CourseProgress | null) {
  if (!p) return null
  const started = COURSES.filter((c) => p.last[c.slug])
  const pick = started.find((c) => nextLesson(c, p)) ?? COURSES.find((c) => nextLesson(c, p))
  if (!pick) return null
  return { course: pick, ref: nextLesson(pick, p)!, started: started.includes(pick) }
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const lessonMeta = (r: LessonRef, readOnly = false) =>
  r.lesson.practice?.length ? `${r.lesson.minutes} min · ${plural(r.lesson.practice.length, 'problem')}` : r.lesson.exercise ? `${r.lesson.minutes} min · design exercise` : `${r.lesson.minutes} min${readOnly ? ' read' : ''}`

/** Monday to Sunday of the current week, as YYYY-MM-DD. */
function thisWeek(now = new Date()) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
    return { day: localDay(d), date: d.getDate() }
  })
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
  const { summary: js } = useLearn(JAVA.slug)
  const ready = progress !== null
  const [goal, setGoal] = useWeeklyGoal()
  const [tab, setTab] = useState<Tab>('all')
  const history = useRef<HTMLDialogElement>(null)
  const pathRef = useRef<HTMLElement>(null)

  const days = progress?.days ?? {}
  const today = localDay()
  const week = thisWeek()
  const sessions = week.filter((d) => days[d.day]).length
  const resume = resumePoint(progress)
  // The hero offers "start here" until its course has been opened or a lesson in it finished.
  const heroStarted = Boolean(resume && (resume.started || doneIn(progress, resume.course.slug, 'lessons').size > 0))

  const cards = [cardOf(dsa, progress, navigate), learnCardOf(JAVA, js, navigate), ...COURSES.filter((c) => c !== dsa).map((c) => cardOf(c, progress, navigate))]
  const anyStarted = cards.some((c) => c.started)
  const recommend = ready && !anyStarted ? (resume?.course.slug ?? dsa.slug) : null
  const inProgress = cards.filter((c) => c.started).length
  const shown = cards.filter((c) => (tab === 'all' ? true : tab === 'progress' ? c.started : !c.started))

  return (
    <div className="learn wide cx">
      <div className="cx-head">
        <div>
          <h1>Courses</h1>
          <p>Coding and system design prep, one lesson and one practice set at a time.</p>
        </div>
        <GoalPill sessions={sessions} goal={goal} setGoal={setGoal} />
      </div>

      <div className="cx-top">
        <Hero
          progress={progress}
          resume={resume}
          started={heroStarted}
          onPath={() => pathRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
        />
        <WeekPanel days={days} today={today} week={week} ready={ready} progress={progress} sessions={sessions} goal={goal} onHistory={() => history.current?.showModal()} />
      </div>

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

      {ready && resume && !heroStarted && (
        <section className="cx-path" ref={pathRef} aria-labelledby="cx-path-h">
          <div>
            <h3 id="cx-path-h">Not sure where to begin?</h3>
            <p>Follow this order. It takes most people 8–10 weeks at 5 sessions a week.</p>
          </div>
          <ol className="cx-steps">
            <li className="cur"><button onClick={() => navigate(`/courses/${dsa.slug}/${lessonsOf(dsa)[0].lesson.id}`)}><span className="cx-n">1</span><b>Big-O basics</b><span>{dsa.short} · Module 1</span></button></li>
            <li><button onClick={() => navigate(`/courses/${dsa.slug}`)}><span className="cx-n">2</span><b>20 coding patterns</b><span>{dsa.short} · Modules 2–{dsa.modules.length}</span></button></li>
            <li><button onClick={() => navigate(`/learn/${JAVA.slug}`)}><span className="cx-n">3</span><b>Java DSA practice</b><span>Optional deep-dive</span></button></li>
            <li><button onClick={() => navigate(`/courses/${sd.slug}`)}><span className="cx-n">4</span><b>System design</b><span>After 1+ years of work</span></button></li>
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

function Hero({ progress, resume, started, onPath }: { progress: CourseProgress | null; resume: ReturnType<typeof resumePoint>; started: boolean; onPath: () => void }) {
  const navigate = useNavigate()
  if (!progress) {
    return <section className="cx-hero" aria-busy="true"><div className="hero-skel" aria-hidden="true" /></section>
  }
  if (!resume) {
    return (
      <section className="cx-hero solo" aria-labelledby="cx-hero-h">
        <div className="cx-hero-main">
          <p className="cx-eyebrow"><StarIcon />Every lesson done</p>
          <h2 id="cx-hero-h">You finished every lesson.</h2>
          <p className="cx-desc">Go back over the problems you needed a hint for, and redo the design exercises against the clock.</p>
        </div>
      </section>
    )
  }

  const { course, ref } = resume
  const all = lessonsOf(course)
  const doneLessons = doneIn(progress, course.slug, 'lessons')
  const solved = doneIn(progress, course.slug, 'problems')
  const open = () => navigate(`/courses/${course.slug}/${ref.lesson.id}`)

  // The lesson before (when resuming), this one, and what follows.
  const from = started ? Math.max(0, ref.index - 1) : ref.index
  const ahead = all.slice(from, from + 3)
  const sameModule = ahead.every((r) => r.moduleIndex === ref.moduleIndex)

  const practice = ref.lesson.practice ?? []
  const practiceDone = practice.filter((q) => solved.has(q.id)).length
  const moduleLessons = ref.module.lessons
  const moduleDone = moduleLessons.filter((l) => doneLessons.has(l.id)).length
  const bar = practice.length ? practiceDone / practice.length : moduleDone / moduleLessons.length

  return (
    <section className="cx-hero" aria-labelledby="cx-hero-h">
      <div className="cx-hero-main">
        {started ? (
          <p className="cx-eyebrow"><PlayFill />Pick up where you left off</p>
        ) : (
          <p className="cx-eyebrow"><StarIcon />Start here · Recommended first lesson</p>
        )}
        <h2 id="cx-hero-h">{ref.lesson.title}</h2>
        <p className="cx-desc">{ref.lesson.summary}</p>
        <div className="cx-crumbs">
          <span>{course.title}</span>
          <span>{started ? `Module ${ref.moduleIndex + 1} · ${ref.module.title}` : `Module ${ref.moduleIndex + 1} · Lesson ${ref.index + 1} of ${all.length}`}</span>
          <span><ClockIcon />{ref.lesson.minutes} min read</span>
        </div>
        <div className="cx-btns">
          <button className="cx-btn primary" onClick={open}>{started ? 'Resume lesson' : 'Start lesson'}<ArrowRightIcon /></button>
          <button className="cx-btn ghost-d" onClick={() => navigate(`/courses/${course.slug}`)}>{started ? 'View syllabus' : 'Preview syllabus'}</button>
        </div>
        <div className="cx-rp">
          {started ? (
            <>
              <div className="cx-rp-bar" role="progressbar" aria-label="This lesson" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(bar * 100)}><i style={{ width: `${bar * 100}%` }} /></div>
              <small>
                {practice.length
                  ? `${Math.round(bar * 100)}% through this lesson · ${practiceDone} of ${plural(practice.length, 'problem')} solved`
                  : `${moduleDone} of ${plural(moduleLessons.length, 'lesson')} done in this module`}
              </small>
            </>
          ) : (
            <small>{practice.length ? `No setup needed: read, then try ${practice.length} short practice ${practice.length === 1 ? 'question' : 'questions'}.` : 'No setup needed: just read along.'}</small>
          )}
        </div>
      </div>

      <div className="cx-upnext">
        <h4>{started ? (sameModule ? 'This module' : 'Your path') : 'Then you’ll learn'}</h4>
        <ol>
          {ahead.map((r) => {
            const done = doneLessons.has(r.lesson.id)
            const cur = r.index === ref.index
            return (
              <li key={r.lesson.id} className={`cx-step ${done ? 'done' : ''} ${cur ? 'cur' : ''}`}>
                <button onClick={() => navigate(`/courses/${course.slug}/${r.lesson.id}`)}>
                  <span className="cx-ck">{done ? <CheckIcon /> : cur && started ? <i className="cx-dot" /> : r.index - from + 1}</span>
                  <span>
                    <b>{r.lesson.title}</b>
                    <span>{done ? `${r.lesson.minutes} min` : `${lessonMeta(r)}${cur ? (started ? ' · in progress' : ' · start here') : ''}`}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        {started ? (
          <button className="cx-more" onClick={() => navigate(`/courses/${course.slug}`)}>See all {course.modules.length} modules<ArrowRightIcon /></button>
        ) : (
          <button className="cx-more" onClick={onPath}>See the full path<ArrowRightIcon /></button>
        )}
      </div>
    </section>
  )
}

// ---------- this week ----------

function WeekPanel({ days, today, week, ready, progress, sessions, goal, onHistory }: {
  days: Record<string, number>; today: string; week: { day: string; date: number }[]; ready: boolean
  progress: CourseProgress | null; sessions: number; goal: number; onHistory: () => void
}) {
  const streak = streakOf(days, today)
  const best = longestStreak(days)
  const lessons = COURSES.reduce((n, c) => n + doneIn(progress, c.slug, 'lessons').size, 0)
  const solved = doneIn(progress, dsa.slug, 'problems').size
  const exercises = COURSES.reduce((n, c) => {
    const done = doneIn(progress, c.slug, 'lessons')
    return n + lessonsOf(c).filter((r) => r.lesson.exercise && done.has(r.lesson.id)).length
  }, 0)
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
              : best ? `Best streak: ${plural(best, 'day')}. Finish one lesson today to start again.` : 'Finish one lesson today to start a streak.'}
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
            <><b>Weekly goal: {plural(goal, 'session')}.</b> A session is a day you finish a lesson or a problem.</>
          )}
        </p>
      </div>
      <div className="cx-totals">
        <div>Lessons<b>{ready ? lessons : '–'}<small> /{TOTAL_LESSONS}</small></b></div>
        <div>Problems<b>{ready ? solved : '–'}<small> /{DSA_PROBLEMS}</small></b></div>
        <div>Exercises<b>{ready ? exercises : '–'}<small> /{TOTAL_EXERCISES}</small></b></div>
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

type Nav = ReturnType<typeof useNavigate>

function cardOf(c: Course, p: CourseProgress | null, navigate: Nav): CardInfo {
  const s = statsOf(c)
  const done = doneIn(p, c.slug, 'lessons')
  const next = p ? nextLesson(c, p) : lessonsOf(c)[0]
  const started = done.size > 0 || Boolean(p?.last[c.slug])
  const isSD = c.slug === 'system-design'
  const syllabus = () => navigate(`/courses/${c.slug}`)
  const goNext = next ? () => navigate(`/courses/${c.slug}/${next.lesson.id}`) : syllabus
  return {
    key: c.slug,
    tone: isSD ? 'green' : 'rust',
    icon: isSD ? <LayersIcon /> : <CodeIcon />,
    tag: isSD ? 'Design · Exercises' : 'Python',
    title: c.title,
    desc: c.tagline,
    meta: [
      [<LayersIcon key="m" />, plural(s.modules, 'module')],
      [<BookIcon key="l" />, plural(s.lessons, 'lesson')],
      [<CodeIcon key="p" />, s.problems ? plural(s.problems, 'problem') : plural(s.exercises, 'design exercise')],
      [<ClockIcon key="h" />, `~${s.hours} h`],
    ],
    done: done.size,
    total: s.lessons,
    unit: 'lessons',
    started,
    loaded: p !== null,
    next: next ? { where: `Module ${next.moduleIndex + 1} · Lesson ${next.index + 1}`, title: next.lesson.title, meta: lessonMeta(next, true), go: goNext } : null,
    go: goNext,
    syllabus,
    level: c.level,
  }
}

function learnCardOf(c: LearnCourse, s: LearnSummary | null, navigate: Nav): CardInfo {
  const counts = courseCounts(c)
  const mastered = s?.stats.mastered ?? 0
  const rec = s?.recommendations.find((r) => r.kind === 'continue' || r.kind === 'next' || r.kind === 'prerequisite')
  const refs = topicsOf(c)
  const here = rec?.topicId ? refs.find((r) => r.topic.id === rec.topicId) : refs[0]
  const modules = c.parts.flatMap((p) => p.modules)
  const started = Boolean(s && (s.recent.length || s.stats.solved || mastered))
  const syllabus = () => navigate(`/learn/${c.slug}`)
  const go = here ? () => navigate(`/learn/${c.slug}/${here.topic.id}`) : syllabus
  return {
    key: c.slug,
    tone: 'java',
    icon: <JavaCup />,
    tag: 'Java · Interactive',
    title: c.title,
    // The card keeps it to one line, like the other courses' taglines.
    desc: 'From your first Java program to interview-level problem solving, in the browser.',
    meta: [
      [<LayersIcon key="m" />, plural(counts.modules, 'module')],
      [<BookIcon key="t" />, plural(counts.topics, 'topic')],
      [<CodeIcon key="e" />, 'Live code editor'],
      [<ClockIcon key="h" />, `~${Math.round((counts.topics * MIN_PER_TOPIC) / 60)} h`],
    ],
    done: mastered,
    total: counts.topics,
    unit: 'topics',
    started,
    loaded: s !== null,
    next: here
      ? { where: `Module ${modules.indexOf(here.module) + 1} · ${here.module.title}`, title: here.topic.title, meta: `${here.topic.minutes} min · ${plural(here.topic.problems.length, 'problem')}`, go }
      : null,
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
            <small>{c.started ? 'Up next' : 'First lesson'} · {c.next.where}</small>
            <b>{c.next.title}</b>
            <span>{c.next.meta}</span>
          </span>
        </button>
      ) : (
        <p className="cx-next done">Every lesson done. Revisit the problems you needed a hint for.</p>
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
const JavaCup = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 18h10a3 3 0 000-6H6zM6 12V6h8a3 3 0 010 6M18 15h2" /></svg>
)
