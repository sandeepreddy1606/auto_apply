'use client'

/**
 * The course cards. Each cover draws the course as its route: one stop per
 * module, filled as you finish them, your current module ringed. The body
 * says what is next and gets you there in one click.
 */
import type { CSSProperties } from 'react'

import { ArrowRightIcon, CheckIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { COURSES, lessonsOf, nextLesson, statsOf } from '@/lib/courses'
import type { Course, CourseProgress } from '@/lib/courses'

import { doneIn } from './useCourseProgress'
import { CourseMark, pct } from './ui'

export default function CourseCards({ progress }: { progress: CourseProgress | null }) {
  return (
    <div className="ccards">
      {COURSES.map((c) => <CourseCard key={c.slug} course={c} progress={progress} />)}
    </div>
  )
}

function CourseCard({ course: c, progress }: { course: Course; progress: CourseProgress | null }) {
  const navigate = useNavigate()
  const s = statsOf(c)
  const done = doneIn(progress, c.slug, 'lessons')
  const solved = doneIn(progress, c.slug, 'problems').size
  const next = progress ? nextLesson(c, progress) : lessonsOf(c)[0]
  const started = done.size > 0 || Boolean(progress?.last[c.slug])
  const p = pct(done.size, s.lessons)
  const currentIdx = next ? c.modules.findIndex((m) => m.id === next.module.id) : c.modules.length - 1
  const fill = next ? currentIdx / Math.max(1, c.modules.length - 1) : 1
  const open = () => navigate(`/courses/${c.slug}`)

  return (
    <article className={`ccard ${c.slug}`}>
      <div className="cc-cover">
        <div className="cc-cover-top">
          <CourseMark slug={c.slug} size="lg" />
          <span className="cc-pct"><b>{progress ? p : '–'}</b>%</span>
        </div>
        <h3 className="cc-name">
          {/* The title is the card's main link; the rest of the cover is clickable through it. */}
          <button className="cc-open" onClick={open}>{c.title}</button>
        </h3>
        <ol className="cc-route" style={{ '--n': c.modules.length, '--fill': fill } as CSSProperties} aria-label={`${c.modules.length} modules`}>
          {c.modules.map((m, i) => {
            const mDone = m.lessons.every((l) => done.has(l.id))
            const here = Boolean(next) && i === currentIdx && started
            return (
              <li key={m.id} className={`${mDone ? 'done' : ''} ${here ? 'here' : ''}`} title={`${i + 1}. ${m.title}${mDone ? ' (complete)' : here ? ' (you are here)' : ''}`}>
                <span className="cr-dot">{mDone && <CheckIcon />}</span>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="cc-body">
        <p className="cc-tagline">{c.tagline}</p>
        <p className="cc-facts">
          {s.modules} modules · {s.lessons} lessons · {s.problems ? `${solved}/${s.problems} problems` : `${s.exercises} design exercises`} · ~{s.hours} h
        </p>

        <div className="cc-bar" role="progressbar" aria-label={`${c.title} lessons completed`} aria-valuemin={0} aria-valuemax={s.lessons} aria-valuenow={done.size}>
          <i style={{ width: `${p}%` }} />
        </div>

        {next ? (
          <button className="cc-next" onClick={() => navigate(`/courses/${c.slug}/${next.lesson.id}`)}>
            <span className="cn-text">
              <small>{started ? 'Up next' : 'First lesson'} · Module {next.moduleIndex + 1}</small>
              <b>{next.lesson.title}</b>
            </span>
            <span className="cn-go">
              {started ? 'Continue' : 'Start'}
              <ArrowRightIcon />
            </span>
          </button>
        ) : (
          <p className="cc-finished">Every lesson done. Revisit the problems you needed a hint for.</p>
        )}

        <div className="cc-foot">
          <span>{c.level}</span>
          <button className="cc-link" onClick={open}>Syllabus &amp; plan</button>
        </div>
      </div>
    </article>
  )
}
