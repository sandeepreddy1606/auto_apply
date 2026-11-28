'use client'

/**
 * One study plan: a header with Start/Continue, then each module as a
 * collapsible group listing its lessons and their problems in rows. Progress,
 * the weekly plan and free resources sit in the side column.
 */
import { use, useEffect, useState } from 'react'

import { CourseMark, Diff, LevelBars, Meter, pct, Ring, Status } from '@/components/courses/ui'
import { doneIn, useCourseProgress } from '@/components/courses/useCourseProgress'
import { BookIcon, CheckIcon, ChevronRight, ExternalIcon, FormIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import PageHeader from '@/components/PageHeader'
import { useToast } from '@/components/Toast'
import { findCourse, nextLesson, problemsOf, statsOf } from '@/lib/courses'

export default function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const course = findCourse(slug)
  const navigate = useNavigate()
  const toast = useToast()
  const { progress, change } = useCourseProgress()
  const [open, setOpen] = useState<Set<string> | null>(null)

  // Open the module you are in once progress loads; the rest start folded.
  const nextModule = course && progress ? nextLesson(course, progress)?.module.id ?? '' : null
  useEffect(() => {
    if (nextModule !== null && open === null) setOpen(new Set(nextModule ? [nextModule] : []))
  }, [nextModule, open])

  if (!course) {
    return (
      <div>
        <PageHeader title="Course not found" backTo="/courses" />
        <div className="card empty-state">
          <b>There is no course at this address.</b>
          <button className="btn" onClick={() => navigate('/courses')}>All courses</button>
        </div>
      </div>
    )
  }

  const s = statsOf(course)
  const done = doneIn(progress, course.slug, 'lessons')
  const solved = doneIn(progress, course.slug, 'problems')
  const next = progress ? nextLesson(course, progress) : undefined
  const started = done.size > 0 || Boolean(progress?.last[course.slug])
  const problems = problemsOf(course)
  const numberOf = new Map(problems.map((r) => [r.problem.id, r.n]))
  const isOpen = (id: string) => open?.has(id) ?? false
  const flip = (id: string) => setOpen((o) => {
    const n = new Set(o ?? [])
    if (n.has(id)) n.delete(id)
    else n.add(id)
    return n
  })
  const allOpen = course.modules.every((m) => isOpen(m.id))

  const toggle = async (id: string, on: boolean) => {
    const err = await change({ course: course.slug, kind: 'problem', id, done: on })
    if (err) toast(err, 'error')
  }

  return (
    <div className="crs wide">
      <nav className="crumbs" aria-label="Breadcrumb">
        <button onClick={() => navigate('/courses')}>Courses</button>
        <ChevronRight />
        <span aria-current="page">{course.short}</span>
      </nav>

      <div className="crs-grid">
        <div className="crs-main">
          <header className={`plan-hero ${course.slug}`}>
            <CourseMark slug={course.slug} size="lg" />
            <div className="ph-body">
              <h1>{course.title}</h1>
              <p>{course.tagline}</p>
              <span className="pc-meta">
                {s.modules} modules · {s.lessons} lessons · {s.problems ? `${s.problems} problems` : `${s.exercises} design exercises`} · ~{s.hours} h · {course.level}
              </span>
            </div>
            {next && (
              <button className="btn primary" onClick={() => navigate(`/courses/${course.slug}/${next.lesson.id}`)}>
                {started ? 'Continue' : 'Start'}
              </button>
            )}
          </header>

          <details className="about">
            <summary>About this course and what you will learn</summary>
            <p>{course.description}</p>
            <ul>
              {course.outcomes.map((o) => <li key={o}><CheckIcon />{o}</li>)}
            </ul>
          </details>

          <div className="groups-bar">
            <span>{done.size} of {s.lessons} lessons done</span>
            <button className="btn ghost sm" onClick={() => setOpen(allOpen ? new Set() : new Set(course.modules.map((m) => m.id)))}>
              {allOpen ? 'Collapse all' : 'Expand all'}
            </button>
          </div>

          <div className="groups">
            {course.modules.map((m, mi) => {
              const mDone = m.lessons.filter((l) => done.has(l.id)).length
              const mProbs = m.lessons.flatMap((l) => l.practice ?? [])
              const mSolved = mProbs.filter((p) => solved.has(p.id)).length
              const opened = isOpen(m.id)
              return (
                <section key={m.id} className={`group ${opened ? 'open' : ''}`}>
                  <button className="g-head" aria-expanded={opened} aria-controls={`g-${m.id}`} onClick={() => flip(m.id)}>
                    <ChevronRight className="g-chev" />
                    <span className="g-num">{String(mi + 1).padStart(2, '0')}</span>
                    <span className="g-title">
                      <b>{m.title}</b>
                      <small>{m.goal}</small>
                    </span>
                    <span className={`g-count ${mDone === m.lessons.length ? 'full' : ''}`}>
                      {mProbs.length ? `${mSolved}/${mProbs.length}` : `${mDone}/${m.lessons.length}`}
                    </span>
                  </button>
                  {opened && (
                    <div className="g-body" id={`g-${m.id}`}>
                      {m.lessons.map((l) => {
                        const lDone = done.has(l.id)
                        return (
                          <div key={l.id} className="g-lesson">
                            <button className={`row lesson ${next?.lesson.id === l.id ? 'next' : ''}`} onClick={() => navigate(`/courses/${course.slug}/${l.id}`)}>
                              <Status on={lDone} label={l.title} />
                              <span className="r-title"><BookIcon className="r-ico" />{l.title}</span>
                              <span className="r-tag">{l.exercise ? 'Lesson + exercise' : 'Lesson'}</span>
                              <span className="r-min">{l.minutes} min</span>
                            </button>
                            {(l.practice ?? []).map((p) => {
                              const on = solved.has(p.id)
                              return (
                                <div key={p.id} className={`row prob ${on ? 'on' : ''}`}>
                                  <Status on={on} label={`Solved ${p.title}`} onToggle={progress ? () => void toggle(p.id, !on) : undefined} />
                                  <a className="r-title" href={p.url} target="_blank" rel="noopener noreferrer">
                                    {numberOf.get(p.id)}. {p.title}<ExternalIcon className="r-ext" />
                                  </a>
                                  <span className="r-tag" />
                                  <Diff level={p.level} />
                                </div>
                              )
                            })}
                            {l.exercise && (
                              <button className="row prob" onClick={() => navigate(`/courses/${course.slug}/${l.id}`)}>
                                <Status on={lDone} label={`${l.title} exercise`} />
                                <span className="r-title"><FormIcon className="r-ico" />Design it yourself</span>
                                <span className="r-tag" />
                                <span className="r-min">{l.exercise.checklist.length} checks</span>
                              </button>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </section>
              )
            })}
          </div>
        </div>

        <aside className="crs-side">
          <section className="panel">
            <h3>Progress</h3>
            {problems.length > 0 ? (
              <div className="ring-row">
                <Ring done={solved.size} total={problems.length} label="solved" />
                <LevelBars problems={problems.map((r) => r.problem)} solved={solved} />
              </div>
            ) : (
              <div className="ring-row">
                <Ring done={done.size} total={s.lessons} label="lessons" />
                <ul className="lvl-bars plain">
                  <li><span className="lb-name">Lessons</span><span className="lb-num"><b>{done.size}</b>/{s.lessons}</span></li>
                  <li><span className="lb-name">Complete</span><span className="lb-num"><b>{pct(done.size, s.lessons)}%</b></span></li>
                </ul>
              </div>
            )}
            {problems.length > 0 && (
              <div className="panel-line">
                <span>Lessons</span>
                <b>{done.size}/{s.lessons}</b>
                <Meter done={done.size} total={s.lessons} label="Lessons done" />
              </div>
            )}
          </section>

          <section className="panel">
            <h3>Suggested plan</h3>
            <p className="panel-sub">{course.pace}</p>
            <ol className="plan">
              {course.plan.map((p) => (
                <li key={p.week}><b>{p.week}</b><span>{p.focus}</span></li>
              ))}
            </ol>
          </section>

          <section className="panel">
            <h3>Free resources</h3>
            <ul className="resources">
              {course.resources.map((r) => (
                <li key={r.url}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}<ExternalIcon /></a>
                  <span>{r.note}</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}
