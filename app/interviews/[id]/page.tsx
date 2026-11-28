'use client'

/**
 * The interview room: the conversation with the AI interviewer, a clock
 * against the planned length, hints, and a composer that handles code. When
 * the round ends, the debrief: verdict, rubric scores, strengths, fixes, what
 * a strong answer covers, and lessons to practise.
 */
import { use, useEffect, useRef, useState } from 'react'

import { fmtClock, KIND_ICON, MessageText, VERDICT_TONE } from '@/components/interviews/parts'
import { ArrowRightIcon, ChevronLeft, CodeIcon, MicIcon, SendIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import PageHeader from '@/components/PageHeader'
import { useToast } from '@/components/Toast'
import { request } from '@/lib/api'
import { findCourse, findLesson } from '@/lib/courses'
import { KINDS, LEVELS, VERDICTS } from '@/lib/interviews'
import type { Feedback, Session } from '@/lib/interviews'

type Busy = null | 'reply' | 'hint' | 'feedback'

const draftKey = (id: string) => `interview-draft:${id}`
const readDraft = (id: string) => {
  try {
    return window.localStorage.getItem(draftKey(id)) ?? ''
  } catch {
    return ''
  }
}
const writeDraft = (id: string, text: string) => {
  try {
    if (text) window.localStorage.setItem(draftKey(id), text)
    else window.localStorage.removeItem(draftKey(id))
  } catch {
    /* private mode: drafts are a convenience only */
  }
}

export default function InterviewRoom({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const navigate = useNavigate()
  const toast = useToast()
  const [s, setS] = useState<Session | null>(null)
  const [missing, setMissing] = useState(false)
  const [text, setText] = useState('')
  const [mono, setMono] = useState(false)
  const [busy, setBusy] = useState<Busy>(null)
  const [now, setNow] = useState(() => Date.now())
  const endRef = useRef<HTMLDivElement>(null)
  const boxRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    request<Session>(`/api/interviews/${id}`)
      .then((x) => {
        setS(x)
        setText(readDraft(id))
      })
      .catch(() => setMissing(true))
  }, [id])

  // The clock runs until the interview ends.
  const ended = Boolean(s?.endedAt || s?.feedback)
  useEffect(() => {
    if (!s || ended) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [s, ended])

  const count = s?.messages.length ?? 0
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [count, busy])

  // Grow the composer with its content, up to a limit set in CSS.
  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [text])

  const onType = (v: string) => {
    setText(v)
    writeDraft(id, v)
  }

  const send = async (hint: boolean) => {
    if (!s || busy) return
    if (!hint && !text.trim()) return
    setBusy(hint ? 'hint' : 'reply')
    try {
      const next = await request<Session>(`/api/interviews/${id}/reply`, { method: 'POST', body: JSON.stringify({ text: hint ? '' : text, hint }) })
      setS(next)
      if (!hint) onType('')
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(null)
      boxRef.current?.focus()
    }
  }

  const getFeedback = async () => {
    if (!s) return
    if (!s.done && !window.confirm('End the interview now and get your feedback?')) return
    setBusy('feedback')
    try {
      setS(await request<Session>(`/api/interviews/${id}/feedback`, { method: 'POST' }))
      writeDraft(id, '')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(null)
    }
  }

  if (missing) {
    return (
      <div>
        <PageHeader title="Interview not found" backTo="/interviews" />
        <div className="card empty-state">
          <b>There is no interview at this address. It may have been deleted.</b>
          <button className="btn" onClick={() => navigate('/interviews')}>All interviews</button>
        </div>
      </div>
    )
  }
  if (!s) return <div className="room"><p className="iv-muted">Loading the interview…</p></div>

  const Icon = KIND_ICON[s.kind]
  const elapsed = (s.endedAt ? new Date(s.endedAt).getTime() : now) - new Date(s.startedAt).getTime()
  const over = elapsed > s.minutes * 60000
  const answered = s.messages.some((m) => m.role === 'candidate')

  return (
    <div className="room wide">
      <div className="room-bar">
        <button className="rb-back" onClick={() => navigate('/interviews')} aria-label="All interviews"><ChevronLeft /></button>
        <span className={`rb-icon ${s.kind}`}><Icon /></span>
        <span className="rb-title">
          <b>{KINDS[s.kind].label} · {s.topic}</b>
          <small>{LEVELS[s.level]}{s.role ? ` · ${s.role}` : ''}</small>
        </span>
        <span className={`rb-clock ${over && !ended ? 'over' : ''}`} aria-label="Time used">
          {fmtClock(elapsed)}<small>/ {s.minutes}:00</small>
        </span>
        {!s.feedback && (
          <button className="btn sm" onClick={() => void getFeedback()} disabled={!!busy || !answered} title={answered ? undefined : 'Answer at least one question first'}>
            {busy === 'feedback' ? 'Writing your debrief…' : 'End & get feedback'}
          </button>
        )}
      </div>

      {s.feedback && <Report s={s} feedback={s.feedback} elapsed={elapsed} />}

      <section className={`chat ${s.feedback ? 'past' : ''}`} aria-label="Transcript">
        {s.feedback && <h2 className="chat-h">Transcript</h2>}
        <ol className="msgs">
          {s.messages.map((m, i) => (
            <li key={i} className={`msg ${m.role} ${m.hint ? 'hint' : ''}`}>
              {m.role === 'interviewer' && <span className="msg-av" aria-hidden="true"><MicIcon /></span>}
              <div className="msg-body">
                <span className="msg-who">{m.role === 'interviewer' ? 'Interviewer' : 'You'}</span>
                {m.hint ? <p className="msg-p hint-note">Asked for a hint</p> : <MessageText text={m.text} />}
              </div>
            </li>
          ))}
          {(busy === 'reply' || busy === 'hint') && (
            <li className="msg interviewer pending" aria-live="polite">
              <span className="msg-av" aria-hidden="true"><MicIcon /></span>
              <div className="msg-body">
                <span className="msg-who">Interviewer</span>
                <span className="typing" aria-label="The interviewer is thinking"><i /><i /><i /></span>
              </div>
            </li>
          )}
        </ol>
        <div ref={endRef} />
      </section>

      {!s.feedback && (
        s.done ? (
          <div className="wrap-up">
            <p><b>The interviewer has wrapped up.</b> Get your debrief: a verdict, scores for each skill, and what to practise next.</p>
            <button className="btn primary" onClick={() => void getFeedback()} disabled={busy === 'feedback'}>
              {busy === 'feedback' ? 'Writing your debrief…' : 'Get my feedback'}
              {busy !== 'feedback' && <ArrowRightIcon />}
            </button>
          </div>
        ) : (
          <div className="composer">
            <textarea
              ref={boxRef}
              className={mono ? 'mono' : ''}
              value={text}
              onChange={(e) => onType(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault()
                  void send(false)
                }
              }}
              placeholder={s.kind === 'coding' ? 'Think out loud, ask a question, or write your code…' : 'Answer as you would out loud…'}
              aria-label="Your answer"
              rows={3}
              disabled={busy === 'feedback'}
            />
            <div className="cp-bar">
              <button className={`cp-tool ${mono ? 'on' : ''}`} onClick={() => setMono((m) => !m)} aria-pressed={mono} title="Monospace, for writing code">
                <CodeIcon /> Code
              </button>
              <button className="cp-tool" onClick={() => void send(true)} disabled={!!busy}>
                Ask for a hint
              </button>
              <span className="cp-tip">Ctrl + Enter to send</span>
              <button className="btn primary cp-send" onClick={() => void send(false)} disabled={!!busy || !text.trim()}>
                {busy === 'reply' ? 'Sending…' : 'Send'}<SendIcon />
              </button>
            </div>
          </div>
        )
      )}
    </div>
  )
}

function Report({ s, feedback: f, elapsed }: { s: Session; feedback: Feedback; elapsed: number }) {
  const navigate = useNavigate()
  const avg = f.scores.reduce((n, x) => n + x.score, 0) / Math.max(1, f.scores.length)
  const lessons = f.practise.map((ref) => {
    const [slug, id] = ref.split('/')
    const c = findCourse(slug)
    const r = c ? findLesson(c, id) : undefined
    return c && r ? { ref, slug, id, title: r.lesson.title, course: c.short, module: r.module.title } : null
  }).filter(Boolean) as { ref: string; slug: string; id: string; title: string; course: string; module: string }[]

  return (
    <section className="report" aria-labelledby="report-h">
      <div className="rp-hero">
        <div className="rp-verdict">
          <h2 id="report-h" className={`rp-title ${VERDICT_TONE[f.verdict]}`}>{VERDICTS[f.verdict]}</h2>
          <p className="rp-summary">{f.summary}</p>
          <p className="rp-meta">{Math.round(elapsed / 60000)} min · {s.messages.filter((m) => m.role === 'candidate').length} answers · average {avg.toFixed(1)} of 4</p>
        </div>
        <ul className="rp-scores">
          {f.scores.map((x) => (
            <li key={x.area}>
              <div className="rs-top">
                <b>{x.area}</b>
                <span className="rs-steps" aria-label={`${x.score} of 4`}>
                  {[1, 2, 3, 4].map((n) => <i key={n} className={n <= x.score ? `on s${x.score}` : ''} />)}
                </span>
              </div>
              {x.note && <p>{x.note}</p>}
            </li>
          ))}
        </ul>
      </div>

      <div className="rp-cols">
        <div className="rp-block keep">
          <h3>Keep doing</h3>
          <ul>{f.strengths.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div className="rp-block fix">
          <h3>Work on</h3>
          <ul>{f.improvements.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      </div>

      {f.ideal && (
        <div className="rp-block ideal">
          <h3>What a strong answer covers</h3>
          <MessageText text={f.ideal} />
        </div>
      )}

      {lessons.length > 0 && (
        <div className="rp-practise">
          <h3>Practise next</h3>
          <div className="rpp-list">
            {lessons.map((l) => (
              <button key={l.ref} className="rpp" onClick={() => navigate(`/courses/${l.slug}/${l.id}`)}>
                <small>{l.course} · {l.module}</small>
                <b>{l.title}</b>
                <ArrowRightIcon />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="rp-again">
        <button className="btn primary" onClick={() => navigate('/interviews')}>Practise another round</button>
      </div>
    </section>
  )
}
