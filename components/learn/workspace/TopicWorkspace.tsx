'use client'

/**
 * Inside a topic: a workspace with five stages (Read, Watch it run, Write it,
 * Test it, Quiz), a start screen before you begin, and a summary when it's
 * done. The top bar shows where you are, the time left, your notes and a
 * hint; each stage has its own bottom bar with the way back and the way on.
 * The stage is in the address (?step=intro|read|watch|write|test|quiz|done,
 * or one of the ten step ids), so a refresh or a link lands on it.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'

import { BulbIcon, CheckIcon, ClockIcon, DocIcon, XIcon } from '@/components/Icons'
import { useOutline, useTopic } from '@/components/learn/useCourse'
import { useActiveTime, useLearn } from '@/components/learn/useLearn'
import { useNavigate } from '@/components/Navigation'
import { findTopic } from '@/lib/learn'
import { stepsOf } from '@/lib/learn/mastery'
import { stageFor, stagesOf, stepsIn } from '@/lib/learn/stages'
import type { StageId } from '@/lib/learn/stages'

import { TestStage, WriteStage } from './CodeStages'
import DesignStage from './DesignStage'
import Done from './Done'
import Intro from './Intro'
import QuizStage from './QuizStage'
import ReadStage, { readMinutes, sectionsOf } from './ReadStage'
import { store } from './shared'
import type { StageProps } from './shared'
import WatchStage from './WatchStage'

export default function TopicWorkspace({ slug, topicId, problemId }: { slug: string; topicId: string; problemId?: string }) {
  // The course's outline and this topic come from the server (answers, solutions and hidden tests stay there).
  const outline = useOutline(slug)
  const loaded = useTopic(slug, topicId)
  const course = outline.data
  const ref = course ? findTopic(course, topicId) : undefined
  const navigate = useNavigate()
  const { summary: s, send } = useLearn(slug)
  useActiveTime(slug)
  const [stage, setStage] = useState<StageId | 'done' | 'intro' | null>(problemId ? 'test' : null)
  const [problem, setProblem] = useState<string | undefined>(problemId)
  const [hint, setHint] = useState(0)
  const [notesOpen, setNotesOpen] = useState(false)
  const t = ref ? loaded.data ?? undefined : undefined
  const stages = useMemo(() => (t ? stagesOf(t, course?.lang) : []), [t, course?.lang])

  const doneSteps = useMemo(() => new Set<string>(t ? s?.rows[t.id]?.steps ?? [] : []), [s, t])
  const mastered = Boolean(t && s?.topics[t.id]?.mastered)
  const isDone = useCallback((id: StageId) => {
    const st = stages.find((x) => x.id === id)
    if (!st || !t) return false
    if (id === 'quiz') return mastered || (s?.rows[t.id]?.quizBest ?? 0) >= (t.assessment.pass ?? 0.8)
    return stepsIn(t, st).every((x) => x === 'master' || doneSteps.has(x))
  }, [stages, t, doneSteps, mastered, s])

  // Where to open: the address, else the start screen for a topic not begun, the
  // first stage not done, or the summary once mastered.
  useEffect(() => {
    if (!t || stage !== null) return
    const q = new URLSearchParams(window.location.search)
    if (q.get('step') === 'intro') return setStage('intro')
    const asked = stageFor(q.get('step'))
    if (q.get('p')) setProblem(q.get('p')!)
    if (asked) return setStage(asked)
    if (!s) return
    const begun = doneSteps.size > 0 || s.rows[t.id]?.quizBest != null
    setStage(mastered ? 'done' : !begun ? 'intro' : stages.find((x) => !isDone(x.id))?.id ?? 'read')
  }, [t, s, stage, stages, mastered, isDone, doneSteps])

  useEffect(() => {
    if (t) void send({ type: 'visit', topic: t.id }).catch(() => {})
    // Once per topic.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t?.id])

  const missing = outline.missing || loaded.missing || Boolean(course && !ref)
  const failed = !missing ? outline.error ?? loaded.error : null
  if (missing || failed) {
    return (
      <div className="lt wide">
        <h1>{missing ? 'Topic not found' : 'Couldn’t load this topic'}</h1>
        {failed && <p role="alert">{failed}</p>}
        <button className="btn" onClick={() => navigate(`/learn/${slug}`)}>Back to the course</button>
      </div>
    )
  }
  if (!course || !ref || !t) return <div className="tw tw-loading" aria-busy="true" />

  const go = (to: StageId | 'done' | 'intro', p?: string) => {
    setStage(to)
    if (to === 'test') setProblem(p ?? problem)
    const url = `/learn/${slug}/${t.id}?step=${to}${to === 'test' && (p ?? problem) ? `&p=${p ?? problem}` : ''}`
    window.history.replaceState(window.history.state, '', url)
    window.scrollTo({ top: 0 })
    setNotesOpen(false)
  }
  const complete = async (id: StageId) => {
    const st = stages.find((x) => x.id === id)
    if (!st) return
    for (const step of stepsIn(t, st)) {
      if (step === 'master' || doneSteps.has(step)) continue
      await send({ type: 'step', topic: t.id, step }).catch(() => {})
    }
  }
  const leave = () => navigate(`/learn/${slug}`)

  if (stage === null) return <div className="tw tw-loading" aria-busy="true" />

  const at = stages.findIndex((x) => x.id === stage)
  const props: StageProps = {
    slug, course, t, s, send, hint, go, complete, done: isDone, leave,
    prev: at > 0 ? { id: stages[at - 1].id, label: stages[at - 1].label } : undefined,
    next: at >= 0 && at < stages.length - 1 ? { id: stages[at + 1].id, label: stages[at + 1].label } : undefined,
  }
  if (stage === 'done') return <Done {...props} />
  if (stage === 'intro') return <Intro {...props} stages={stages.map(({ id, label }) => ({ id, label }))} />

  const all = stepsOf(t)
  const doneN = all.filter((x) => doneSteps.has(x) || (x === 'master' && mastered)).length
  const minutesLeft = Math.max(1, Math.round(t.minutes * (1 - doneN / all.length)))
  const time = stage === 'read' ? `${readMinutes(sectionsOf(t, course.lang))} min read` : `${stage === 'test' ? 'about ' : ''}${minutesLeft} min left`

  return (
    <div className="tw" data-stage={stage}>
      <header className="tw-top">
        <button className="tw-close" onClick={leave} aria-label="Close the topic and go back to the course" title="Back to the course"><XIcon /></button>
        <p className="tw-crumbs"><span>{ref.module.title} /</span> <b>{t.title}</b></p>
        <ol className="tw-stepper" aria-label="Stages">
          {stages.map((st, i) => {
            const d = isDone(st.id)
            return (
              <li key={st.id}>
                {i > 0 && <span className="tw-sep" aria-hidden="true" />}
                <button className={`${st.id === stage ? 'on' : ''} ${d ? 'done' : ''}`} onClick={() => go(st.id)} aria-current={st.id === stage ? 'step' : undefined}>
                  <span className="tw-num">{d && st.id !== stage ? <CheckIcon /> : i + 1}</span>
                  <span className="tw-step-label">{st.label}</span>
                </button>
              </li>
            )
          })}
        </ol>
        <span className="tw-time"><ClockIcon />{time}</span>
        <button className={`tw-tool ${notesOpen ? 'on' : ''}`} onClick={() => setNotesOpen((o) => !o)} aria-expanded={notesOpen}><DocIcon />Notes</button>
        <button className="tw-tool" onClick={() => setHint((n) => n + 1)} title={stage === 'read' ? 'Show the key terms' : stage === 'watch' ? 'A nudge for the prediction' : stage === 'quiz' ? 'What the question is about' : 'Open the next hint'}><BulbIcon />Hint</button>
      </header>
      {notesOpen && <Notes slug={slug} topic={t.id} onClose={() => setNotesOpen(false)} />}
      {stage === 'read' && <ReadStage key="read" {...props} />}
      {stage === 'watch' && <WatchStage key="watch" {...props} />}
      {stage === 'write' && (t.design && !t.problems.length ? <DesignStage key="design" {...props} /> : <WriteStage key="write" {...props} />)}
      {stage === 'test' && <TestStage key={`test-${problem ?? ''}`} {...props} problem={problem} />}
      {stage === 'quiz' && <QuizStage key="quiz" {...props} />}
    </div>
  )
}

/** Your notes on this topic, kept in this browser. */
function Notes({ slug, topic, onClose }: { slug: string; topic: string; onClose: () => void }) {
  const key = `learn:notes:${slug}:${topic}`
  const [text, setText] = useState(() => store.get(key) ?? '')
  return (
    <aside className="tw-notes" aria-label="Your notes">
      <header>
        <b>Your notes</b>
        <button onClick={onClose} aria-label="Close notes"><XIcon /></button>
      </header>
      <textarea
        value={text}
        onChange={(e) => { setText(e.target.value); store.set(key, e.target.value) }}
        placeholder="Anything worth remembering: a rule, a mistake you made, a trick."
        autoFocus
      />
      <small>Saved in this browser as you type.</small>
    </aside>
  )
}
