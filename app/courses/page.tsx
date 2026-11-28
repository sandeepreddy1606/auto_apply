'use client'

/**
 * Courses home: where to pick up (with your totals), a study calendar that
 * tracks streaks, then the course cards and nothing else.
 */
import { CourseMark } from '@/components/courses/ui'
import CourseCards from '@/components/courses/CourseCards'
import StudyCalendar from '@/components/courses/StudyCalendar'
import { doneIn, useCourseProgress } from '@/components/courses/useCourseProgress'
import { ArrowRightIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { COURSES, findCourse, lessonsOf, localDay, nextLesson, problemsOf, recentDays, statsOf } from '@/lib/courses'
import type { Course, CourseProgress } from '@/lib/courses'

const dsa = findCourse('dsa')!
const DSA_PROBLEMS = problemsOf(dsa).map((r) => r.problem)
const TOTAL_LESSONS = COURSES.reduce((n, c) => n + statsOf(c).lessons, 0)

/** The course and lesson to resume: the most recently opened unfinished course, else the first unfinished. */
function resumePoint(p: CourseProgress | null) {
  if (!p) return null
  const started = COURSES.filter((c) => p.last[c.slug])
  const pick = started.find((c) => nextLesson(c, p)) ?? COURSES.find((c) => nextLesson(c, p))
  if (!pick) return null
  return { course: pick, ref: nextLesson(pick, p)!, started: started.includes(pick) }
}

export default function CoursesPage() {
  const navigate = useNavigate()
  const { progress } = useCourseProgress()
  const ready = progress !== null

  const lessonsDone = COURSES.reduce((n, c) => n + doneIn(progress, c.slug, 'lessons').size, 0)
  const solved = doneIn(progress, 'dsa', 'problems').size
  const days = progress?.days ?? {}
  const thisWeek = recentDays(days, localDay(), 7).reduce((n, d) => n + d.n, 0)
  const resume = resumePoint(progress)

  return (
    <div className="learn wide">
      <header className="learn-head">
        <h1>Courses</h1>
        <p>Coding and system design prep, one lesson and one practice set at a time.</p>
      </header>

      <div className="learn-top">
        <section className="hero" aria-labelledby="hero-h">
          {!ready ? (
            <div className="hero-skel" aria-hidden="true" />
          ) : resume ? (
            <>
              <h2 id="hero-h" className="hero-title">{resume.ref.lesson.title}</h2>
              <p className="hero-sum">{resume.ref.lesson.summary}</p>
              <p className="hero-meta">
                <span className="hm-course"><CourseMark slug={resume.course.slug} />{resume.course.short}</span>
                <span>·</span>Module {resume.ref.moduleIndex + 1} · {resume.ref.module.title}
                <span>·</span>{resume.ref.lesson.minutes} min read
                {resume.ref.lesson.practice?.length ? <><span>·</span>{resume.ref.lesson.practice.length} problems</> : null}
                {resume.ref.lesson.exercise ? <><span>·</span>design exercise</> : null}
              </p>
              <div className="hero-actions">
                <button className="btn hero-btn" onClick={() => navigate(`/courses/${resume.course.slug}/${resume.ref.lesson.id}`)}>
                  {resume.started ? 'Resume lesson' : 'Start the first lesson'}<ArrowRightIcon />
                </button>
                <button className="hero-link" onClick={() => navigate(`/courses/${resume.course.slug}`)}>View the syllabus</button>
              </div>
              <ComingUp course={resume.course} from={resume.ref.index} />
            </>
          ) : (
            <>
              <h2 id="hero-h" className="hero-title">You finished every lesson.</h2>
              <p className="hero-sum">Go back over the problems you needed a hint for, and redo the design exercises against the clock.</p>
            </>
          )}

          <dl className="hero-figs">
            <div><dt>Lessons</dt><dd>{ready ? lessonsDone : '–'}<small>/{TOTAL_LESSONS}</small></dd></div>
            <div><dt>Problems solved</dt><dd>{ready ? solved : '–'}<small>/{DSA_PROBLEMS.length}</small></dd></div>
            <div><dt>This week</dt><dd>{ready ? thisWeek : '–'}<small>{thisWeek === 1 ? 'item' : 'items'}</small></dd></div>
          </dl>
        </section>

        <StudyCalendar days={days} ready={ready} />
      </div>

      <CourseCards progress={progress} />
    </div>
  )
}

/** The next few lessons after the one to resume, so the path ahead is visible. */
function ComingUp({ course, from }: { course: Course; from: number }) {
  const navigate = useNavigate()
  const ahead = lessonsOf(course).slice(from + 1, from + 4)
  if (!ahead.length) return null
  return (
    <div className="ahead">
      <h3 className="ahead-label">Coming up</h3>
      <ol>
        {ahead.map((r) => (
          <li key={r.lesson.id}>
            <button onClick={() => navigate(`/courses/${course.slug}/${r.lesson.id}`)}>
              <span className="ah-num">{String(r.index + 1).padStart(2, '0')}</span>
              <span className="ah-title">{r.lesson.title}</span>
              <span className="ah-meta">{r.module.title} · {r.lesson.minutes} min</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
