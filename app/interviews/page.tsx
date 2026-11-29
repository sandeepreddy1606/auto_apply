'use client'

/**
 * Interviews: set up a mock interview (round, topic, level, length, format,
 * interviewer style, your resume, a job to practise for), your progress per
 * round, and past interviews with their verdicts.
 */
import { useEffect, useState } from 'react'

import { useAuth } from '@/components/AuthProvider'
import { fmtDate, KIND_ICON, VerdictPill } from '@/components/interviews/parts'
import { ArrowRightIcon, XIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { useToast } from '@/components/Toast'
import { request } from '@/lib/api'
import { career } from '@/lib/career-api'
import { INTERVIEWER_NAMES, KINDS, LENGTHS, LEVELS, NEEDS_RESUME, progressOf, STAGES, STYLES, SURPRISE, topicsFor } from '@/lib/interviews'
import type { InterviewerStyle, InterviewKind, InterviewMode, Seniority, Session, SessionSummary } from '@/lib/interviews'

type AiStatus = Awaited<ReturnType<typeof career.llmStatus>>
const KIND_ORDER: InterviewKind[] = ['coding', 'system-design', 'behavioral', 'resume', 'technical', 'hr']

export default function InterviewsPage() {
  const navigate = useNavigate()
  const { status } = useAuth()
  const toast = useToast()
  const [kind, setKind] = useState<InterviewKind>('coding')
  const [topic, setTopic] = useState(SURPRISE)
  const [level, setLevel] = useState<Seniority>('mid')
  const [minutes, setMinutes] = useState(KINDS.coding.minutes)
  const [role, setRole] = useState('')
  const [mode, setMode] = useState<InterviewMode>('video')
  const [style, setStyle] = useState<InterviewerStyle>('balanced')
  const [useResume, setUseResume] = useState(true)
  const [hasResume, setHasResume] = useState<boolean | null>(null)
  const [job, setJob] = useState<{ id: number; title: string } | null>(null)
  const [starting, setStarting] = useState(false)
  const [past, setPast] = useState<SessionSummary[] | null>(null)
  const [ai, setAi] = useState<AiStatus | null>(null)

  useEffect(() => {
    request<SessionSummary[]>('/api/interviews').then(setPast).catch(() => setPast([]))
    career.llmStatus().then(setAi).catch(() => {})
    request<unknown[]>('/api/resume/bases').then((b) => setHasResume(Array.isArray(b) && b.length > 0)).catch(() => setHasResume(false))
    // Opened from a job ("Practise an interview"): practise for that job.
    const jid = Number(new URLSearchParams(window.location.search).get('job'))
    if (Number.isInteger(jid) && jid > 0) {
      request<{ id: number; title: string; company_name: string }>(`/api/jobs/${jid}`)
        .then((j) => {
          setJob({ id: j.id, title: `${j.title} at ${j.company_name}` })
          setRole(j.title)
          setKind('behavioral')
          setMinutes(KINDS.behavioral.minutes)
        })
        .catch(() => {})
    }
  }, [])

  const pickKind = (k: InterviewKind) => {
    setKind(k)
    setTopic(topicsFor(k)[0])
    setMinutes(KINDS[k].minutes)
  }

  const needsResume = NEEDS_RESUME.has(kind) && hasResume === false

  const start = async () => {
    setStarting(true)
    try {
      const s = await request<Session>('/api/interviews', {
        method: 'POST',
        body: JSON.stringify({ kind, topic, level, minutes, role, mode, style, useResume: useResume && hasResume !== false, jobId: job?.id ?? null }),
      })
      navigate(`/interviews/${s.id}`)
    } catch (e) {
      toast((e as Error).message, 'error')
      setStarting(false)
    }
  }

  const remove = async (id: string) => {
    if (!window.confirm('Delete this interview and its feedback?')) return
    try {
      await request(`/api/interviews/${id}`, { method: 'DELETE' })
      setPast((p) => (p ?? []).filter((x) => x.id !== id))
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }

  const aiReady = ai ? ai.provider !== 'manual' : true
  const owner = status?.user?.role !== 'member'
  const progress = past ? progressOf(past) : []
  // The latest interview left open in the last day: offer to carry on with it.
  const open = past?.find((p) => !p.verdict && !p.endedAt && Date.now() - new Date(p.startedAt).getTime() < 24 * 3600_000)

  return (
    <div className="iv wide">
      <header className="iv-head">
        <h1>Interviews</h1>
        <p>Practise face to face with an AI interviewer that asks follow-ups on your real experience, nudges you when you are stuck, and debriefs you like a hiring committee.</p>
      </header>

      {open && (
        <div className="iv-resume" role="status">
          <span className={`ivl-icon ${open.kind}`}>{(() => { const I = KIND_ICON[open.kind]; return <I /> })()}</span>
          <span className="ivr-main">
            <b>{open.turns ? 'You have an interview in progress' : 'You set up an interview'}</b>
            <small>{KINDS[open.kind].label} · {open.jobTitle || open.topic} · {open.turns} {open.turns === 1 ? 'answer' : 'answers'} so far</small>
          </span>
          <button className="btn primary sm" onClick={() => navigate(`/interviews/${open.id}`)}>{open.turns ? 'Rejoin' : 'Join'}<ArrowRightIcon /></button>
        </div>
      )}

      <section className="iv-setup" aria-labelledby="setup-h">
        <h2 id="setup-h" className="sr-only">Set up an interview</h2>
        <div className="iv-kinds six" role="radiogroup" aria-label="Round">
          {KIND_ORDER.map((k) => {
            const Icon = KIND_ICON[k]
            const on = k === kind
            return (
              <button key={k} role="radio" aria-checked={on} className={`iv-kind ${k} ${on ? 'on' : ''}`} onClick={() => pickKind(k)} disabled={starting}>
                <span className="ik-icon"><Icon /></span>
                <b>{KINDS[k].label}</b>
                <span className="ik-blurb">{KINDS[k].blurb}</span>
                <span className="ik-areas">{KINDS[k].areas.slice(0, 3).join(' · ')}</span>
              </button>
            )
          })}
        </div>

        <div className="iv-form">
          {job && (
            <div className="iv-job">
              <span>Practising for <b>{job.title}</b>. The interviewer reads the job description.</span>
              <button className="link-btn" onClick={() => setJob(null)}>Not for this job</button>
            </div>
          )}
          <label className="ivf">
            <span>Topic</span>
            <select value={topic} onChange={(e) => setTopic(e.target.value)} disabled={starting}>
              {topicsFor(kind).map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          {kind !== 'hr' && (
            <div className="ivf">
              <span id="lvl-l">Level</span>
              <div className="seg-pick" role="radiogroup" aria-labelledby="lvl-l">
                {(Object.keys(LEVELS) as Seniority[]).map((l) => (
                  <button key={l} role="radio" aria-checked={level === l} className={level === l ? 'on' : ''} onClick={() => setLevel(l)} disabled={starting}>{LEVELS[l]}</button>
                ))}
              </div>
            </div>
          )}
          <div className="ivf">
            <span id="len-l">Length</span>
            <div className="seg-pick" role="radiogroup" aria-labelledby="len-l">
              {LENGTHS.map((m) => (
                <button key={m} role="radio" aria-checked={minutes === m} className={minutes === m ? 'on' : ''} onClick={() => setMinutes(m)} disabled={starting}>{m} min</button>
              ))}
            </div>
          </div>
          <div className="ivf">
            <span id="mode-l">Format</span>
            <div className="seg-pick" role="radiogroup" aria-labelledby="mode-l">
              <button role="radio" aria-checked={mode === 'video'} className={mode === 'video' ? 'on' : ''} onClick={() => setMode('video')} disabled={starting}>Face to face</button>
              <button role="radio" aria-checked={mode === 'chat'} className={mode === 'chat' ? 'on' : ''} onClick={() => setMode('chat')} disabled={starting}>Chat</button>
            </div>
          </div>
          <div className="ivf">
            <span id="sty-l">Interviewer</span>
            <div className="seg-pick" role="radiogroup" aria-labelledby="sty-l">
              {(Object.keys(STYLES) as InterviewerStyle[]).map((k) => (
                <button key={k} role="radio" aria-checked={style === k} className={style === k ? 'on' : ''} onClick={() => setStyle(k)} disabled={starting} title={STYLES[k].brief}>{STYLES[k].label}</button>
              ))}
            </div>
          </div>
          <label className="ivf grow">
            <span>Role you are aiming for <small>optional</small></span>
            <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Backend engineer at a fintech" maxLength={120} disabled={starting} />
          </label>
          <label className={`iv-toggle ${hasResume === false ? 'off' : ''}`}>
            <input
              type="checkbox"
              checked={(useResume || NEEDS_RESUME.has(kind)) && hasResume !== false}
              onChange={(e) => setUseResume(e.target.checked)}
              disabled={starting || hasResume === false || NEEDS_RESUME.has(kind)}
            />
            <span>
              <b>Ask about my resume</b>
              <small>{hasResume === false ? 'Add your resume in Settings → Resume to use this.' : 'Questions and follow-ups use your real jobs, projects and skills.'}</small>
            </span>
          </label>
          <div className="iv-flow" aria-label="How this round goes">
            <span>How it goes, with {INTERVIEWER_NAMES[style]}:</span>
            <ol>{STAGES[kind].map((x) => <li key={x.id}>{x.label}</li>)}</ol>
          </div>
          <div className="iv-go">
            <button className="btn primary iv-start" onClick={() => void start()} disabled={starting || !aiReady || needsResume}>
              {starting ? <><span className="iv-spin" aria-hidden="true" />Setting up the room…</> : <>Start the interview<ArrowRightIcon /></>}
            </button>
            <p className={`iv-ai ${(ai && !aiReady) || needsResume ? 'warn' : ''}`}>
              {needsResume
                ? 'A resume deep-dive asks about your own projects: add your resume first.'
                : !ai ? 'Getting your interviewer ready…' : aiReady
                  ? mode === 'video' ? 'Use headphones for the best experience. Answer out loud, as on a real call.' : 'Your interviewer replies as you watch. Answer as you would in a real interview.'
                  : owner
                    ? <>The interviewer needs live AI, but AI is set to manual. <button className="link-btn" onClick={() => navigate('/settings/ai')}>Open Settings → AI</button></>
                    : 'The interviewer is unavailable right now. Please try again later.'}
            </p>
          </div>
        </div>
      </section>

      {progress.length > 0 && (
        <section className="iv-progress" aria-labelledby="prog-h">
          <h2 id="prog-h">Your progress</h2>
          <ul>
            {progress.map((p) => {
              const Icon = KIND_ICON[p.kind]
              const trend = p.scores.length > 1 ? p.scores[p.scores.length - 1] - p.scores[0] : 0
              return (
                <li key={p.kind}>
                  <span className={`ivl-icon ${p.kind}`}><Icon /></span>
                  <span className="ivp-main">
                    <b>{KINDS[p.kind].label}</b>
                    <small>{p.count} {p.count === 1 ? 'interview' : 'interviews'} · average {p.average.toFixed(1)} of 4{trend > 0.2 ? ' · improving' : trend < -0.2 ? ' · slipping' : ''}</small>
                  </span>
                  <span className="ivp-bars" aria-label={`Recent scores: ${p.scores.join(', ')} of 4`}>
                    {p.scores.map((x, i) => <i key={i} style={{ height: `${(x / 4) * 100}%` }} className={x >= 3 ? 'good' : x >= 2 ? 'mid' : 'low'} />)}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section className="iv-past" aria-labelledby="past-h">
        <h2 id="past-h">Past interviews</h2>
        {past === null ? (
          <p className="iv-muted">Loading…</p>
        ) : past.length === 0 ? (
          <p className="iv-muted">Your interviews and their debriefs will be kept here.</p>
        ) : (
          <ul className="iv-list">
            {past.map((p) => {
              const Icon = KIND_ICON[p.kind]
              return (
                <li key={p.id}>
                  <button className="ivl-row" onClick={() => navigate(`/interviews/${p.id}`)}>
                    <span className={`ivl-icon ${p.kind}`}><Icon /></span>
                    <span className="ivl-main">
                      <b>{KINDS[p.kind].label} · {p.jobTitle || p.topic}</b>
                      <small>
                        {fmtDate(p.startedAt)} · {p.mode === 'video' ? 'Face to face' : 'Chat'} · {p.turns} {p.turns === 1 ? 'answer' : 'answers'}
                        {p.score != null ? ` · ${p.score.toFixed(1)} of 4` : ''}
                      </small>
                    </span>
                    {p.verdict ? <VerdictPill verdict={p.verdict} /> : <span className="verdict open">{p.endedAt ? 'Ended' : p.turns ? 'In progress' : 'Not started'}</span>}
                  </button>
                  <button className="ivl-del" onClick={() => void remove(p.id)} aria-label={`Delete ${KINDS[p.kind].label} interview from ${fmtDate(p.startedAt)}`}><XIcon /></button>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
