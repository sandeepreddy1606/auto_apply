'use client'

/**
 * Interviews: set up a mock interview with the AI interviewer (round, topic,
 * level, length, the role you are aiming for), and your past interviews with
 * their verdicts.
 */
import { useEffect, useState } from 'react'

import { fmtDate, KIND_ICON, VerdictPill } from '@/components/interviews/parts'
import { ArrowRightIcon, XIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { useToast } from '@/components/Toast'
import { request } from '@/lib/api'
import { career } from '@/lib/career-api'
import { KINDS, LENGTHS, LEVELS, SURPRISE, topicsFor } from '@/lib/interviews'
import type { InterviewKind, Seniority, Session, SessionSummary } from '@/lib/interviews'

type AiStatus = Awaited<ReturnType<typeof career.llmStatus>>
const KIND_ORDER: InterviewKind[] = ['coding', 'system-design', 'behavioral']

export default function InterviewsPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [kind, setKind] = useState<InterviewKind>('coding')
  const [topic, setTopic] = useState(SURPRISE)
  const [level, setLevel] = useState<Seniority>('mid')
  const [minutes, setMinutes] = useState(KINDS.coding.minutes)
  const [role, setRole] = useState('')
  const [starting, setStarting] = useState(false)
  const [past, setPast] = useState<SessionSummary[] | null>(null)
  const [ai, setAi] = useState<AiStatus | null>(null)

  useEffect(() => {
    request<SessionSummary[]>('/api/interviews').then(setPast).catch(() => setPast([]))
    career.llmStatus().then(setAi).catch(() => {})
  }, [])

  const pickKind = (k: InterviewKind) => {
    setKind(k)
    setTopic(SURPRISE)
    setMinutes(KINDS[k].minutes)
  }

  const start = async () => {
    setStarting(true)
    try {
      const s = await request<Session>('/api/interviews', { method: 'POST', body: JSON.stringify({ kind, topic, level, minutes, role }) })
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

  return (
    <div className="iv wide">
      <header className="iv-head">
        <h1>Interviews</h1>
        <p>Practise with an AI interviewer that asks follow-ups, nudges you when you are stuck, and debriefs you like a hiring committee.</p>
      </header>

      <section className="iv-setup" aria-labelledby="setup-h">
        <h2 id="setup-h" className="sr-only">Set up an interview</h2>
        <div className="iv-kinds" role="radiogroup" aria-label="Round">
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
          <label className="ivf">
            <span>Topic</span>
            <select value={topic} onChange={(e) => setTopic(e.target.value)} disabled={starting}>
              {topicsFor(kind).map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <div className="ivf">
            <span id="lvl-l">Level</span>
            <div className="seg-pick" role="radiogroup" aria-labelledby="lvl-l">
              {(Object.keys(LEVELS) as Seniority[]).map((l) => (
                <button key={l} role="radio" aria-checked={level === l} className={level === l ? 'on' : ''} onClick={() => setLevel(l)} disabled={starting}>{LEVELS[l]}</button>
              ))}
            </div>
          </div>
          <div className="ivf">
            <span id="len-l">Length</span>
            <div className="seg-pick" role="radiogroup" aria-labelledby="len-l">
              {LENGTHS.map((m) => (
                <button key={m} role="radio" aria-checked={minutes === m} className={minutes === m ? 'on' : ''} onClick={() => setMinutes(m)} disabled={starting}>{m} min</button>
              ))}
            </div>
          </div>
          <label className="ivf grow">
            <span>Role you are aiming for <small>optional</small></span>
            <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Backend engineer at a fintech" maxLength={120} disabled={starting} />
          </label>
          <div className="iv-go">
            <button className="btn primary iv-start" onClick={() => void start()} disabled={starting || !aiReady}>
              {starting ? <><span className="iv-spin" aria-hidden="true" />Your interviewer is getting ready…</> : <>Start the interview<ArrowRightIcon /></>}
            </button>
            <p className={`iv-ai ${ai && !aiReady ? 'warn' : ''}`}>
              {!ai ? 'Checking the AI…' : aiReady
                ? ai.provider === 'anthropic-api'
                  ? `Runs on the Claude API. Each reply is one AI call: ${ai.calls_today} today.`
                  : `Runs on Claude Code with your Pro plan. Each reply is one AI call: ${ai.calls_today} used today.`
                : <>The interviewer needs live AI, but AI is set to manual. <button className="link-btn" onClick={() => navigate('/settings/ai')}>Open Settings → AI</button></>}
            </p>
          </div>
        </div>
      </section>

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
                      <b>{KINDS[p.kind].label} · {p.topic}</b>
                      <small>{fmtDate(p.startedAt)} · {LEVELS[p.level]} · {p.turns} {p.turns === 1 ? 'answer' : 'answers'}{p.role ? ` · ${p.role}` : ''}</small>
                    </span>
                    {p.verdict ? <VerdictPill verdict={p.verdict} /> : <span className="verdict open">{p.endedAt ? 'Ended' : 'In progress'}</span>}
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
