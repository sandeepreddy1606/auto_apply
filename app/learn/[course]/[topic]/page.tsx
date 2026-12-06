'use client'

/**
 * One topic, one step at a time (the ten steps in lib/learn/types). A sticky
 * outline shows where you are; "Done" finishes a step and moves on. Mastery
 * comes from the last step: the assessment, graded on the server, plus solved
 * problems; a mastered topic comes back for review on a schedule.
 */
import { use, useEffect, useMemo, useState } from 'react'

import Blocks, { QuizCard } from '@/components/learn/Blocks'
import { useActiveTime, useLearn } from '@/components/learn/useLearn'
import { ArrowRightIcon, CheckIcon, ChevronLeft, ChevronRight } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { curriculumIds, findLearnCourse, findTopic, STEP_LABEL } from '@/lib/learn'
import type { QuizItem, StepId, Topic } from '@/lib/learn'
import { stepsOf } from '@/lib/learn/mastery'
import type { Mastery } from '@/lib/learn/mastery'

const DIFF_LABEL: Record<string, string> = { beginner: 'Beginner', easy: 'Easy', medium: 'Medium', hard: 'Hard', advanced: 'Advanced' }

export default function TopicPage({ params }: { params: Promise<{ course: string; topic: string }> }) {
  const { course: slug, topic: topicId } = use(params)
  const course = findLearnCourse(slug)
  const ref = course ? findTopic(course, topicId) : undefined
  const navigate = useNavigate()
  const { summary, send } = useLearn(slug)
  useActiveTime(slug)
  const steps = useMemo(() => (ref ? stepsOf(ref.topic) : []), [ref])
  const [step, setStep] = useState<StepId>('understand')
  const [saving, setSaving] = useState(false)

  // The step is in the address, so a refresh or a shared link lands on it.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('step') as StepId | null
    if (q && steps.includes(q)) setStep(q)
  }, [steps])
  useEffect(() => {
    if (ref) void send({ type: 'visit', topic: ref.topic.id }).catch(() => {})
    // Once per topic.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref?.topic.id])

  if (!course || !ref) {
    return (
      <div className="lt wide">
        <h1>Topic not found</h1>
        <button className="btn" onClick={() => navigate(`/learn/${slug}`)}>Back to the course</button>
      </div>
    )
  }
  const t = ref.topic
  const done = new Set(summary?.rows[t.id]?.steps ?? [])
  const mastery = summary?.topics[t.id]
  const idx = steps.indexOf(step)
  const titles = curriculumIds(course)

  const goStep = (s: StepId) => {
    setStep(s)
    window.history.replaceState(window.history.state, '', `/learn/${slug}/${t.id}?step=${s}`)
    window.scrollTo({ top: 0 })
  }
  const finish = async () => {
    setSaving(true)
    try {
      await send({ type: 'step', topic: t.id, step })
    } finally {
      setSaving(false)
    }
    if (idx < steps.length - 1) goStep(steps[idx + 1])
  }

  return (
    <div className="lt wide">
      <aside className="lt-side" aria-label="Topic outline">
        <button className="lt-back" onClick={() => navigate(`/learn/${slug}`)}><ChevronLeft />{course.short}</button>
        <p className="lt-module">{ref.module.title}</p>
        <h1 className="lt-title">{t.title}</h1>
        <p className="lt-meta">{DIFF_LABEL[t.difficulty]} · about {t.minutes} min</p>
        {mastery && <MasteryChip m={mastery} />}
        <ol className="lt-steps">
          {steps.map((s, i) => (
            <li key={s}>
              <button className={`${s === step ? 'on' : ''} ${done.has(s) ? 'done' : ''}`} onClick={() => goStep(s)} aria-current={s === step ? 'step' : undefined}>
                <span className="lt-step-no">{done.has(s) ? <CheckIcon /> : i + 1}</span>
                {STEP_LABEL[s]}
              </button>
            </li>
          ))}
        </ol>
      </aside>

      <main className="lt-main">
        <header className="lt-head">
          <span className="lt-step-tag">Step {idx + 1} of {steps.length}</span>
          <h2>{STEP_LABEL[step]}</h2>
        </header>

        {step === 'understand' && (
          <>
            <p className="lt-summary">{t.summary}</p>
            <div className="lt-goals">
              <section>
                <h3>You’ll be able to</h3>
                <ul>{t.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
              </section>
              {t.prerequisites.length > 0 && (
                <section>
                  <h3>Builds on</h3>
                  <ul className="lt-prereqs">
                    {t.prerequisites.map((p) => {
                      const st = summary?.topics[p]
                      const info = titles.get(p)
                      return (
                        <li key={p}>
                          {info?.written ? <button className="link-btn" onClick={() => navigate(`/learn/${slug}/${p}`)}>{info.title}</button> : <span>{info?.title ?? p}</span>}
                          <small>{st?.mastered ? 'mastered' : info?.written ? 'recommended first' : 'coming soon'}</small>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )}
            </div>
          </>
        )}

        {step !== 'problems' && step !== 'evaluate' && step !== 'master' && <Blocks blocks={t.steps[step] ?? []} topic={t.id} send={send} />}

        {step === 'problems' && <ProblemList t={t} slug={slug} solved={new Set(summary?.solved ?? [])} next={summary?.nextProblem?.topic === t.id ? summary.nextProblem.id : null} />}

        {step === 'evaluate' && (
          <>
            {(t.steps.evaluate?.length ?? 0) > 0 && <Blocks blocks={t.steps.evaluate!} topic={t.id} send={send} />}
            <section className="lt-mistakes">
              <h3>Common mistakes</h3>
              <ul>{t.mistakes.map((m) => <li key={m}>{m}</li>)}</ul>
            </section>
            <section className="lt-interview">
              <h3>Interview questions</h3>
              {t.interview.map((q) => (
                <details key={q.q}>
                  <summary>{q.q}</summary>
                  <p>{q.a}</p>
                </details>
              ))}
            </section>
          </>
        )}

        {step === 'master' && <Master t={t} m={mastery} send={send} />}

        <nav className="lt-nav" aria-label="Steps">
          {idx > 0 ? <button className="btn" onClick={() => goStep(steps[idx - 1])}><ChevronLeft />{STEP_LABEL[steps[idx - 1]]}</button> : <span />}
          {step !== 'master' && (
            <button className="btn primary" onClick={() => void finish()} disabled={saving}>
              {done.has(step) ? 'Next' : 'Done'}: {STEP_LABEL[steps[idx + 1]]}<ArrowRightIcon />
            </button>
          )}
        </nav>
      </main>
    </div>
  )
}

function MasteryChip({ m }: { m: Mastery }) {
  return (
    <div className={`lt-mastery ${m.status}`}>
      <b>{m.status === 'mastered' ? 'Mastered' : m.status === 'review' ? 'Review due' : m.status === 'learning' ? 'In progress' : 'Not started'}</b>
      <small>{m.stepsDone}/{m.stepsTotal} steps · {m.solved.length} solved</small>
    </div>
  )
}

function ProblemList({ t, slug, solved, next }: { t: Topic; slug: string; solved: Set<string>; next: string | null }) {
  const navigate = useNavigate()
  return (
    <div className="lt-problems">
      <p className="lt-summary">Solve them in order: each one adds a twist. Hints come one at a time, and the solutions open once you’ve solved a problem (or used every hint).</p>
      <ol>
        {t.problems.map((p, i) => (
          <li key={p.id}>
            <button onClick={() => navigate(`/learn/${slug}/${t.id}/${p.id}`)} className={solved.has(p.id) ? 'solved' : ''}>
              <span className="lt-p-no">{solved.has(p.id) ? <CheckIcon /> : i + 1}</span>
              <span className="lt-p-text"><b>{p.title}</b><small>{p.concepts.map((c) => c.replace(/-/g, ' ')).join(' · ')}</small></span>
              {next === p.id && <span className="lt-p-next">Recommended next</span>}
              {t.assessment.problems.includes(p.id) && <span className="lt-p-assess">Assessment</span>}
              <span className={`lt-diff ${p.difficulty}`}>{DIFF_LABEL[p.difficulty]}</span>
              <ChevronRight />
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

type Send = ReturnType<typeof useLearn>['send']
type Graded = { score: number; passed: boolean; results: { id: string; ok: boolean; why: string }[] }

function Master({ t, m, send }: { t: Topic; m: Mastery | undefined; send: Send }) {
  const review = m?.status === 'review'
  // A review asks three of the assessment questions again; the assessment asks them all.
  const items = useMemo<QuizItem[]>(() => (review ? [...t.assessment.quiz].sort(() => Math.random() - 0.5).slice(0, 3) : t.assessment.quiz), [review, t])
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [result, setResult] = useState<Graded | null>(null)
  const [busy, setBusy] = useState(false)
  const [round, setRound] = useState(0)
  const all = items.every((q) => answers[q.id] !== undefined)
  const submit = async () => {
    setBusy(true)
    try {
      setResult(await send<Graded>({ type: review ? 'review' : 'assessment', topic: t.id, answers }))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="lt-master">
      {m && (
        <section className={`lt-check ${m.mastered ? 'ok' : ''}`}>
          <h3>{m.mastered ? (review ? 'Mastered, and due for a quick review' : 'Mastered') : 'To master this topic'}</h3>
          {m.mastered && !review ? (
            <p>You finished the lessons, solved the problems and passed the assessment. It will come back for a short review so it sticks.</p>
          ) : (
            <ul>
              {(review ? ['Answer three questions to keep it fresh'] : m.missing).map((x) => <li key={x}>{x}</li>)}
            </ul>
          )}
        </section>
      )}
      <section className="lt-assess" aria-labelledby="as-h">
        <h3 id="as-h">{review ? 'Review' : 'Assessment'}</h3>
        <p className="lt-summary">{review ? 'Three questions from this topic.' : `${items.length} questions. You need ${Math.round((t.assessment.pass ?? 0.8) * 100)}% to pass, and you can retake it.`}</p>
        <div key={round} className="lt-quiz-list">
          {items.map((q, i) => <QuizCard key={q.id} item={q} topic={t.id} number={i + 1} onAnswer={(a) => setAnswers((x) => ({ ...x, [q.id]: a }))} />)}
        </div>
        {result ? (
          <div className={`lt-result ${result.passed ? 'ok' : ''}`} role="status">
            <b>{Math.round(result.score * 100)}% · {result.passed ? 'Passed' : 'Not yet'}</b>
            <ul>
              {result.results.map((r, i) => <li key={r.id} className={r.ok ? 'ok' : 'bad'}><b>{i + 1}. {r.ok ? 'Right' : 'Wrong'}</b> {r.why}</li>)}
            </ul>
            <button className="btn" onClick={() => { setResult(null); setAnswers({}); setRound((n) => n + 1) }}>Take it again</button>
          </div>
        ) : (
          <button className="btn primary" onClick={() => void submit()} disabled={!all || busy}>{busy ? 'Grading…' : all ? 'Submit answers' : `Answer all ${items.length} questions`}</button>
        )}
      </section>
      <section className="lt-takeaways">
        <h3>Key takeaways</h3>
        <ul>{t.takeaways.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>
      <section className="lt-sources">
        <h3>Sources</h3>
        <ul>{t.sources.map((s) => <li key={s.title}>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : s.title}</li>)}</ul>
      </section>
    </div>
  )
}
