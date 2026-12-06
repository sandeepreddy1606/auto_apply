'use client'

/**
 * The course cards: the interactive courses first (components/learn/LearnCard),
 * then the reading courses. A card says what the course is, how far you are
 * and what's next; the stages live inside the course, not on the card.
 */
import LearnCard from '@/components/learn/LearnCard'
import { ArrowRightIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { COURSES, lessonsOf, nextLesson, statsOf } from '@/lib/courses'
import { LEARN_COURSES } from '@/lib/learn'
import type { Course, CourseProgress } from '@/lib/courses'

import { doneIn } from './useCourseProgress'
import { CourseMark, pct } from './ui'

export default function CourseCards({ progress }: { progress: CourseProgress | null }) {
  return (
    <div className="ccards">
      {LEARN_COURSES.map((c) => <LearnCard key={c.slug} course={c} />)}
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
