'use client'

/**
 * Step 1 of 3: set up an AI interview, on one screen.
 *
 *   left    the round (six tiles), the settings (topic, level, duration,
 *           format, interviewer, role) and the resume the interviewer reads
 *   right   what this round will be like (stages, what's scored, the
 *           interviewer) and Next
 *
 * Next creates the interview and opens the readiness check (step 2). The
 * choices are kept for this tab, and the resume choice is always checked
 * against the resumes you actually have (an old upload may have expired).
 */
import { useEffect, useState } from 'react'
import type { KeyboardEvent } from 'react'

import { useAuth } from '@/components/AuthProvider'
import InProgress from '@/components/interviews/InProgress'
import type { ActiveInterview } from '@/components/interviews/InProgress'
import { KIND_ICON } from '@/components/interviews/parts'
import ResumePicker, { resumeLabel, useResumeOptions, validResume } from '@/components/interviews/ResumePicker'
import { ArrowRightIcon, ChevronLeft } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { request } from '@/lib/api'
import type { ApiError } from '@/lib/api'
import { career } from '@/lib/career-api'
import { INTERVIEWER_NAMES, KINDS, LENGTHS, LEVELS, NEEDS_RESUME, STAGES, STYLES, topicsFor } from '@/lib/interviews'
import type { InterviewerStyle, InterviewKind, InterviewMode, Seniority, Session } from '@/lib/interviews'

const ORDER: InterviewKind[] = ['coding', 'behavioral', 'resume', 'system-design', 'technical', 'hr']
const DRAFT = 'interview-setup'

interface Setup {
  kind: InterviewKind
  topic: string
  level: Seniority
  minutes: number
  mode: InterviewMode
  style: InterviewerStyle
  role: string
  resume: string
}

const fresh = (kind: InterviewKind = 'coding'): Setup => ({
  kind, topic: topicsFor(kind)[0], level: 'mid', minutes: KINDS[kind].minutes, mode: 'video', style: 'balanced', role: '', resume: 'default',
})

/** A saved draft, if it still makes sense. */
function readDraft(): Setup | null {
  try {
    const d = JSON.parse(window.sessionStorage.getItem(DRAFT) || 'null') as Setup | null
    if (!d || !Object.hasOwn(KINDS, d.kind)) return null
    return {
      ...fresh(d.kind),
      ...d,
      topic: topicsFor(d.kind).includes(d.topic) ? d.topic : topicsFor(d.kind)[0],
      minutes: LENGTHS.includes(d.minutes) ? d.minutes : KINDS[d.kind].minutes,
      level: d.level in LEVELS ? d.level : 'mid',
      style: d.style in STYLES ? d.style : 'balanced',
      mode: d.mode === 'chat' ? 'chat' : 'video',
      role: typeof d.role === 'string' ? d.role.slice(0, 120) : '',
    }
  } catch {
    return null
  }
}

/** Arrow keys move between the choices of a radio group (and choose), as in native radio groups. */
function radioKeys<T>(e: KeyboardEvent<HTMLElement>, values: T[], current: T, pick: (v: T) => void) {
  const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
  if (!step) return
  e.preventDefault()
  const i = (values.indexOf(current) + step + values.length) % values.length
  pick(values[i])
  const buttons = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')
  buttons[i]?.focus()
}

function Seg<T extends string | number>({ id, label, options, value, onChange, disabled }: {
  id: string
  label: string
  options: { value: T; label: string; title?: string }[]
  value: T
  onChange: (v: T) => void
  disabled?: boolean
}) {
  return (
    <div className="ivs-field">
      <span id={id} className="ivs-label">{label}</span>
      <div className="ivs-seg" role="radiogroup" aria-labelledby={id} onKeyDown={(e) => radioKeys(e, options.map((o) => o.value), value, onChange)}>
        {options.map((o) => (
          <button
            key={String(o.value)}
            role="radio"
            aria-checked={value === o.value}
            tabIndex={value === o.value ? 0 : -1}
            className={value === o.value ? 'on' : ''}
            onClick={() => onChange(o.value)}
            title={o.title}
            disabled={disabled}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

type AiStatus = Awaited<ReturnType<typeof career.llmStatus>>

export default function NewInterviewPage() {
  const navigate = useNavigate()
  const { status } = useAuth()
  const [v, setV] = useState<Setup | null>(null)
  const [job, setJob] = useState<{ id: number; title: string } | null>(null)
  const [ai, setAi] = useState<AiStatus | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [allow, setAllow] = useState<{ limit: number; used: number } | null>(null)
  const [fsOk, setFsOk] = useState(true)
  const [active, setActive] = useState<ActiveInterview | null>(null)
  const resumes = useResumeOptions()

  // Up front: today's allowance (hosted), an interview already in progress
  // (only one runs at a time), and whether this browser can do full screen at all.
  const loadSummary = () =>
    request<{ allowance: { limit: number; used: number }; active: ActiveInterview | null }>('/api/interviews/summary')
      .then((r) => {
        setAllow(r.allowance)
        setActive(r.active)
      })
      .catch(() => {})
  useEffect(() => {
    setFsOk(Boolean(document.fullscreenEnabled))
    void loadSummary()
  }, [])

  // Start from the address (?kind, ?job), the draft for this tab, or the defaults.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const draft = readDraft()
    const kindParam = q.get('kind')
    const kind = kindParam && Object.hasOwn(KINDS, kindParam) ? (kindParam as InterviewKind) : null
    const start = draft ?? fresh()
    setV(kind && kind !== start.kind ? { ...start, kind, topic: topicsFor(kind)[0], minutes: KINDS[kind].minutes } : start)
    const jid = Number(q.get('job'))
    if (Number.isInteger(jid) && jid > 0) {
      request<{ id: number; title: string; company_name: string }>(`/api/jobs/${jid}`)
        .then((j) => {
          setJob({ id: j.id, title: `${j.title} at ${j.company_name}` })
          setV((cur) => (cur ? {
            ...cur,
            role: cur.role || j.title,
            ...(kind ? {} : { kind: 'behavioral' as InterviewKind, topic: topicsFor('behavioral')[0], minutes: KINDS.behavioral.minutes }),
          } : cur))
        })
        .catch(() => {})
    }
    career.llmStatus().then(setAi).catch(() => {})
  }, [])

  // Keep the choices for this tab.
  useEffect(() => {
    if (!v) return
    try {
      window.sessionStorage.setItem(DRAFT, JSON.stringify(v))
    } catch {
      /* private mode */
    }
  }, [v])

  // The resume choice must exist (and be one, for a resume deep-dive).
  const needsResume = v ? NEEDS_RESUME.has(v.kind) : false
  useEffect(() => {
    if (!v || !resumes.opts) return
    const ok = validResume(resumes.opts, v.resume, needsResume)
    if (ok !== v.resume) setV((cur) => (cur ? { ...cur, resume: ok } : cur))
  }, [v, resumes.opts, needsResume])

  if (!v) return <div className="ivs wide"><div className="skeleton" style={{ height: 520 }} /></div>

  // Always from the latest state, so a slow load can't undo a change.
  const set = (patch: Partial<Setup>) => {
    setError(null)
    setV((cur) => (cur ? { ...cur, ...patch } : cur))
  }
  const pickKind = (k: InterviewKind) => set({ kind: k, topic: topicsFor(k)[0], minutes: KINDS[k].minutes })

  const aiReady = ai ? ai.provider !== 'manual' : true
  const owner = status?.user?.role !== 'member'
  const label = resumeLabel(resumes.opts, v.resume)
  const resumeMissing = needsResume && (!v.resume || v.resume === 'none')
  const left = allow && allow.limit > 0 ? Math.max(0, allow.limit - allow.used) : null
  const blocker = active
    ? 'in_progress'
    : !fsOk
    ? 'Interviews run in full screen, which this browser can’t do (iPhone and iPad browsers don’t allow it). Use a computer, or Chrome on an Android phone.'
    : left === 0
      ? `You’ve used today’s ${allow!.limit} practice interviews. You can start more tomorrow.`
      : !aiReady
        ? (owner ? 'AI is set to manual. Turn on live AI in Settings → AI to interview.' : 'The interviewer is unavailable right now. Please try again later.')
        : resumeMissing ? 'A resume deep-dive needs your resume: upload one on the left.'
          : null

  const next = async () => {
    setBusy(true)
    setError(null)
    try {
      const s = await request<Session>('/api/interviews', {
        method: 'POST',
        body: JSON.stringify({ ...v, useResume: v.resume !== 'none', jobId: job?.id ?? null }),
      })
      navigate(`/interviews/${s.id}`)
    } catch (e) {
      const err = e as ApiError
      if (err.code === 'in_progress') void loadSummary()
      else setError(err.message)
      setBusy(false)
    }
  }

  const K = KINDS[v.kind]
  const Icon = KIND_ICON[v.kind]
  const name = INTERVIEWER_NAMES[v.style]

  return (
    <div className="ivs wide">
      <header className="ivs-head">
        <button className="ivs-back" onClick={() => navigate('/interviews')} aria-label="Back to interviews"><ChevronLeft /></button>
        <h1>Set up your AI interview</h1>
        <ol className="iv-steps ivs-steps" aria-label="Steps">
          <li className="on" aria-current="step">Configure</li>
          <li>Check</li>
          <li>Interview</li>
        </ol>
      </header>

      <div className="ivs-body">
        <div className="ivs-card">
          <div className="ivs-sec">
            <span id="round-l" className="ivs-label">Round</span>
            <div className="ivs-rounds" role="radiogroup" aria-labelledby="round-l" onKeyDown={(e) => radioKeys(e, ORDER, v.kind, pickKind)}>
              {ORDER.map((k) => {
                const I = KIND_ICON[k]
                const on = v.kind === k
                return (
                  <button key={k} role="radio" aria-checked={on} tabIndex={on ? 0 : -1} className={`ivs-round ${k} ${on ? 'on' : ''}`} onClick={() => pickKind(k)} disabled={busy}>
                    <span className="ivs-round-icon" aria-hidden="true"><I /></span>
                    <span className="ivs-round-name">{KINDS[k].label}</span>
                    <span className="ivs-round-min">{KINDS[k].minutes} min</span>
                  </button>
                )
              })}
            </div>
          </div>

          {job && (
            <div className="ivs-job">
              <span>Practising for <b>{job.title}</b>. The interviewer reads the job description.</span>
              <button className="link-btn" onClick={() => setJob(null)}>Not for this job</button>
            </div>
          )}

          <div className="ivs-sec" role="group" aria-label="Settings">
            <div className="ivs-fields">
              <label className="ivs-field">
                <span className="ivs-label">Topic</span>
                <select value={v.topic} onChange={(e) => set({ topic: e.target.value })} disabled={busy}>
                  {topicsFor(v.kind).map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              {v.kind !== 'hr' ? (
                <Seg id="lvl" label="Level" value={v.level} onChange={(x) => set({ level: x })} disabled={busy}
                  options={(Object.keys(LEVELS) as Seniority[]).map((l) => ({ value: l, label: LEVELS[l] }))} />
              ) : (
                <div className="ivs-field">
                  <span className="ivs-label">Level</span>
                  <p className="ivs-na">A screening call is the same for every level.</p>
                </div>
              )}
              <Seg id="len" label="Duration" value={v.minutes} onChange={(x) => set({ minutes: x })} disabled={busy}
                options={LENGTHS.map((m) => ({ value: m, label: `${m} min` }))} />
              <Seg id="fmt" label="Format" value={v.mode} onChange={(x) => set({ mode: x })} disabled={busy}
                options={[{ value: 'video' as InterviewMode, label: 'Face to face' }, { value: 'chat' as InterviewMode, label: 'Typed chat' }]} />
              <Seg id="sty" label="Interviewer" value={v.style} onChange={(x) => set({ style: x })} disabled={busy}
                options={(Object.keys(STYLES) as InterviewerStyle[]).map((k) => ({ value: k, label: STYLES[k].label, title: STYLES[k].brief }))} />
              <label className="ivs-field">
                <span className="ivs-label">Role you’re aiming for <small>optional</small></span>
                <input value={v.role} onChange={(e) => set({ role: e.target.value })} placeholder="Backend engineer at a fintech" maxLength={120} disabled={busy} />
              </label>
            </div>
          </div>

          <div className="ivs-sec" role="group" aria-labelledby="resume-l">
            <span id="resume-l" className="ivs-label">Resume the interviewer reads {needsResume && <small>required for this round</small>}</span>
            <ResumePicker
              opts={resumes.opts}
              loadError={resumes.error}
              onRetry={() => void resumes.reload()}
              value={v.resume}
              onChange={(r) => set({ resume: r })}
              required={needsResume}
              onUploaded={(r) => {
                void resumes.reload().then(() => set({ resume: r }))
              }}
            />
          </div>
        </div>

        <aside className="ivs-preview" aria-label="Your interview">
          <div className="ivs-pv-top">
            <span className={`ivs-pv-icon ${v.kind}`} aria-hidden="true"><Icon /></span>
            <div>
              <h2>{K.label}</h2>
              <p className="ivs-pv-meta">
                {v.minutes} min · {v.mode === 'video' ? 'face to face' : 'typed'}{v.kind !== 'hr' ? ` · ${LEVELS[v.level].toLowerCase()}` : ''}
              </p>
            </div>
          </div>
          <p className="ivs-pv-blurb">{K.blurb}</p>

          <div className="ivs-pv-block">
            <h3>How it goes</h3>
            <ol className="ivs-pv-stages">{STAGES[v.kind].map((x) => <li key={x.id}>{x.label}</li>)}</ol>
          </div>
          <div className="ivs-pv-block">
            <h3>Scored on</h3>
            <p className="ivs-pv-areas">{K.areas.join(' · ')}</p>
          </div>
          <div className="ivs-pv-block">
            <h3>With</h3>
            <p className="ivs-pv-who"><b>{name}</b>, {STYLES[v.style].label.toLowerCase()}: {STYLES[v.style].brief.replace(/\.$/, '')}.</p>
            <p className="ivs-pv-who">Reading {v.resume === 'none' ? 'no resume' : label ? <b>{label}</b> : 'your resume'}{job ? <>, for <b>{job.title}</b></> : null}.</p>
          </div>

          <div className="ivs-pv-go">
            {active && <InProgress a={active} variant="ink" onEnded={() => void loadSummary()} />}
            {(error || (blocker && !active)) && <p className="ivs-msg bad on-ink" role="alert">{error || blocker}</p>}
            <button className="btn hero-btn ivs-next" onClick={() => void next()} disabled={busy || Boolean(blocker)}>
              {busy ? <><span className="iv-spin" aria-hidden="true" />Setting up…</> : <>Next: check your devices<ArrowRightIcon /></>}
            </button>
            <p className="ivs-pv-fine">
              {left !== null && left > 0 ? `${left} of ${allow!.limit} interviews left today. ` : ''}The clock starts when you press Start after the check. Full screen is required.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

