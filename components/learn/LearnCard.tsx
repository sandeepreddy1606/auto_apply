'use client'

/**
 * An interactive course's card on the Courses page: the title, what it is,
 * your progress and where you are, and Continue. The stages live inside the
 * course, not on the card.
 */
import { ArrowRightIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { courseCounts, topicsOf } from '@/lib/learn'
import type { CourseOutline as LearnCourse } from '@/lib/learn/public'

import { useLearn } from './useLearn'

export default function LearnCard({ course }: { course: LearnCourse }) {
  const navigate = useNavigate()
  const { summary: s } = useLearn(course.slug)
  const counts = courseCounts(course)
  const mastered = s?.stats.mastered ?? 0
  const pct = Math.round((mastered / Math.max(1, counts.topics)) * 100)
  const rec = s?.recommendations.find((r) => r.kind === 'continue' || r.kind === 'next' || r.kind === 'prerequisite')
  const here = rec?.topicId ? topicsOf(course).find((r) => r.topic.id === rec.topicId) : undefined
  const started = Boolean(s && (s.recent.length || s.stats.solved || mastered))
  const open = () => navigate(`/learn/${course.slug}`)
  return (
    <article className="ccard lcard">
      <div className="lcard-top">
        <svg className="lcard-ring" viewBox="0 0 36 36" aria-label={`${pct}% of topics mastered`}>
          <circle cx="18" cy="18" r="15.5" className="track" />
          <circle cx="18" cy="18" r="15.5" className="fill" style={{ strokeDasharray: `${(pct / 100) * 97.4} 97.4` }} />
          <text x="18" y="21" textAnchor="middle">{s ? `${pct}%` : '–'}</text>
        </svg>
        <span className="lcard-tag">{course.lang === 'design' ? 'Interactive · Design' : course.lang === 'python' ? 'Interactive · Python' : 'Interactive · Java'}</span>
      </div>
      <h3 className="cc-name"><button className="cc-open" onClick={open}>{course.title}</button></h3>
      <p className="lcard-desc">{course.description}</p>
      <p className="lcard-facts">
        <b>{mastered}</b> of {counts.topics} topics completed
        {s ? <> · {s.stats.solved} problems solved{s.stats.accuracy != null ? ` · ${Math.round(s.stats.accuracy * 100)}% accuracy` : ''}{s.stats.streak ? ` · ${s.stats.streak}-day streak` : ''}</> : null}
      </p>
      <button className="cc-next" onClick={() => (here ? navigate(`/learn/${course.slug}/${here.topic.id}`) : open())}>
        <span className="cn-text">
          <small>{started ? 'You’re on' : 'Start with'}</small>
          <b>{here ? here.topic.title : 'The course overview'}</b>
        </span>
        <span className="cn-go">{started ? 'Continue' : 'Start'}<ArrowRightIcon /></span>
      </button>
      <div className="cc-foot">
        <span>{course.level}</span>
        <button className="cc-link" onClick={open}>Open the course</button>
      </div>
    </article>
  )
}
