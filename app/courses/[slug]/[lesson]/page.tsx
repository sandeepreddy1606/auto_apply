'use client'

/**
 * One lesson as a split workspace: the lesson on the left, its practice set,
 * design exercise or module outline on the right. A top bar holds the lesson
 * list drawer, previous/next and "mark complete".
 */
import { use, useEffect, useState } from 'react'

import LessonBlocks from '@/components/courses/LessonBlocks'
import { Diff, LevelBars, Meter, Status } from '@/components/courses/ui'
import { doneIn, useCourseProgress } from '@/components/courses/useCourseProgress'
import { CheckIcon, ChevronLeft, ChevronRight, ExternalIcon, ListIcon, XIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import PageHeader from '@/components/PageHeader'
import { useToast } from '@/components/Toast'
import { findCourse, findLesson, lessonsOf, problemsOf } from '@/lib/courses'

type Tab = 'practice' | 'exercise' | 'module'

export default function LessonPage({ params }: { params: Promise<{ slug: string; lesson: string }> }) {
  const { slug, lesson: lessonId } = use(params)
  const course = findCourse(slug)
  const ref = course ? findLesson(course, lessonId) : undefined
  const navigate = useNavigate()
  const toast = useToast()
  const { progress, change } = useCourseProgress()
  const [drawer, setDrawer] = useState(false)
  const [tab, setTab] = useState<Tab | null>(null)

  // Remember where you are, for "Continue". Keyed on ids: ref is a new object every render.
  const courseSlug = course?.slug
  const foundId = ref?.lesson.id
  useEffect(() => {
    if (courseSlug && foundId) void change({ course: courseSlug, kind: 'visit', id: foundId })
  }, [courseSlug, foundId, change])

  useEffect(() => {
    if (!drawer) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawer])

  if (!course || !ref) {
    return (
      <div>
        <PageHeader title="Lesson not found" backTo={course ? `/courses/${course.slug}` : '/courses'} />
        <div className="card empty-state">
          <b>There is no lesson at this address.</b>
          <button className="btn" onClick={() => navigate(course ? `/courses/${course.slug}` : '/courses')}>Back to the course</button>
        </div>
      </div>
    )
  }

  const { lesson, module, moduleIndex } = ref
  const all = lessonsOf(course)
  const prev = all[ref.index - 1]
  const next = all[ref.index + 1]
  const done = doneIn(progress, course.slug, 'lessons')
  const solved = doneIn(progress, course.slug, 'problems')
  const isDone = done.has(lesson.id)
  const probs = lesson.practice ?? []
  const nSolved = probs.filter((q) => solved.has(q.id)).length
  const numberOf = new Map(problemsOf(course).map((r) => [r.problem.id, r.n]))

  const tabs: [Tab, string][] = [
    ...(probs.length ? [['practice', `Practice ${nSolved}/${probs.length}`] as [Tab, string]] : []),
    ...(lesson.exercise ? [['exercise', 'Exercise'] as [Tab, string]] : []),
    ['module', `Module ${moduleIndex + 1}`],
  ]
  const current: Tab = tab && tabs.some(([t]) => t === tab) ? tab : tabs[0][0]

  const save = async (c: Parameters<typeof change>[0], ok?: string) => {
    const err = await change(c)
    if (err) toast(err, 'error')
    else if (ok) toast(ok, 'success')
  }
  const go = (id: string) => {
    setDrawer(false)
    setTab(null)
    navigate(`/courses/${course.slug}/${id}`)
  }

  return (
    <div className="ide">
      <div className="ide-bar">
        <button className="ib-btn" onClick={() => navigate(`/courses/${course.slug}`)} title={`Back to ${course.title}`} aria-label="Back to the course">
          <ChevronLeft />
        </button>
        <button className="ib-btn ib-list" onClick={() => setDrawer(true)} aria-haspopup="dialog">
          <ListIcon />
          <span>{course.short}</span>
        </button>
        <span className="ib-pos">{ref.index + 1} / {all.length}</span>
        <span className="ib-nav">
          <button className="ib-btn" disabled={!prev} onClick={() => prev && go(prev.lesson.id)} title={prev ? `Previous: ${prev.lesson.title}` : undefined} aria-label="Previous lesson">
            <ChevronLeft />
          </button>
          <button className="ib-btn" disabled={!next} onClick={() => next && go(next.lesson.id)} title={next ? `Next: ${next.lesson.title}` : undefined} aria-label="Next lesson">
            <ChevronRight />
          </button>
        </span>
        <span className="ib-gap" />
        <button
          className={`ib-done ${isDone ? 'on' : ''}`}
          onClick={() => void save({ course: course.slug, kind: 'lesson', id: lesson.id, done: !isDone }, isDone ? undefined : 'Lesson complete')}
          aria-pressed={isDone}
        >
          <CheckIcon />
          {isDone ? 'Completed' : 'Mark complete'}
        </button>
      </div>

      <div className="ide-panes">
        <section className="pane" aria-label="Lesson">
          <div className="pane-tabs" role="tablist">
            <span className="pt-tab on" role="tab" aria-selected="true">Lesson</span>
          </div>
          <div className="pane-body lesson">
            <h1 className="l-title">{lesson.title}</h1>
            <div className="l-tags">
              <span className="tag">Module {moduleIndex + 1} · {module.title}</span>
              <span className="tag">{lesson.minutes} min</span>
              {isDone && <span className="tag done"><CheckIcon />Completed</span>}
            </div>
            <p className="lesson-summary">{lesson.summary}</p>
            <LessonBlocks blocks={lesson.blocks} />
            <div className="l-foot">
              {next ? (
                <button className="btn" onClick={() => go(next.lesson.id)}>Next: {next.lesson.title}<ChevronRight /></button>
              ) : (
                <button className="btn" onClick={() => navigate(`/courses/${course.slug}`)}>Back to the course</button>
              )}
            </div>
          </div>
        </section>

        <section className="pane side" aria-label="Practice">
          <div className="pane-tabs" role="tablist">
            {tabs.map(([t, label]) => (
              <button key={t} role="tab" aria-selected={current === t} className={`pt-tab ${current === t ? 'on' : ''}`} onClick={() => setTab(t)}>
                {label}
              </button>
            ))}
          </div>
          <div className="pane-body">
            {current === 'practice' && (
              <>
                <div className="pr-summary">
                  <LevelBars problems={probs} solved={solved} />
                  <p>Easy to hard. Give each one 25–30 minutes before reading a solution, and tick it only when you can solve it on your own.</p>
                </div>
                <ul className="pr-list">
                  {probs.map((q) => {
                    const on = solved.has(q.id)
                    return (
                      <li key={q.id} className={on ? 'on' : ''}>
                        <div className="pr-row">
                          <Status on={on} label={`Solved ${q.title}`} onToggle={progress ? () => void save({ course: course.slug, kind: 'problem', id: q.id, done: !on }) : undefined} />
                          <a href={q.url} target="_blank" rel="noopener noreferrer" className="pr-title">
                            {numberOf.get(q.id)}. {q.title}<ExternalIcon />
                          </a>
                          <Diff level={q.level} />
                        </div>
                        {q.hint && (
                          <details className="pr-hint">
                            <summary>Hint</summary>
                            <p>{q.hint}</p>
                          </details>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </>
            )}

            {current === 'exercise' && lesson.exercise && (
              <div className="ex">
                <h2>Your turn</h2>
                <p>{lesson.exercise.prompt}</p>
                <p className="ex-note">Set a 35-minute timer and sketch your design on paper first: requirements, estimates, API, data model, diagram, then the deep dives.</p>
                <details className="ex-check">
                  <summary>Compare with the checklist ({lesson.exercise.checklist.length})</summary>
                  <ol>
                    {lesson.exercise.checklist.map((c) => <li key={c}>{c}</li>)}
                  </ol>
                </details>
              </div>
            )}

            {current === 'module' && (
              <div className="mod">
                <p className="mod-goal">{module.goal}</p>
                <ol className="mod-list">
                  {module.lessons.map((l) => (
                    <li key={l.id}>
                      <button className={`ml-row ${l.id === lesson.id ? 'here' : ''}`} onClick={() => go(l.id)} aria-current={l.id === lesson.id ? 'page' : undefined}>
                        <Status on={done.has(l.id)} label={l.title} />
                        <span>{l.title}</span>
                        <small>{l.minutes} min</small>
                      </button>
                    </li>
                  ))}
                </ol>
                <div className="panel-line">
                  <span>{course.short} lessons</span>
                  <b>{done.size}/{all.length}</b>
                  <Meter done={done.size} total={all.length} label="Course progress" />
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {drawer && (
        <div className="drawer-scrim" onMouseDown={(e) => e.target === e.currentTarget && setDrawer(false)}>
          <aside className="drawer" role="dialog" aria-modal="true" aria-label={`${course.title} lessons`}>
            <div className="dr-head">
              <b>{course.title}</b>
              <span>{done.size}/{all.length} lessons</span>
              <button className="ib-btn" onClick={() => setDrawer(false)} aria-label="Close" autoFocus><XIcon /></button>
            </div>
            <div className="dr-body">
              {course.modules.map((m, mi) => (
                <div key={m.id} className="dr-mod">
                  <div className="dr-mod-title">{String(mi + 1).padStart(2, '0')} · {m.title}</div>
                  {m.lessons.map((l) => (
                    <button key={l.id} className={`ml-row ${l.id === lesson.id ? 'here' : ''}`} onClick={() => go(l.id)} aria-current={l.id === lesson.id ? 'page' : undefined}>
                      <Status on={done.has(l.id)} label={l.title} />
                      <span>{l.title}</span>
                      <small>{l.practice?.length ? `${l.practice.filter((p) => solved.has(p.id)).length}/${l.practice.length}` : `${l.minutes} min`}</small>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
