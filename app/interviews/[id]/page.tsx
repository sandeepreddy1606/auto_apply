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
import { streamTurn } from '@/components/interviews/turnClient'
import type { TurnBody } from '@/components/interviews/turnClient'
import VideoRoom from '@/components/interviews/VideoRoom'
import { againInput, INTERVIEWER_NAMES, KINDS, LEVELS, STAGES, stageOf, transcriptMarkdown, VERDICTS, voiceSummary } from '@/lib/interviews'
import type { Feedback, Session, SessionSummary } from '@/lib/interviews'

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

  /** The interviewer's reply as it streams in. */
  const [streaming, setStreaming] = useState('')

  const turn = async (body: TurnBody, kind: Busy) => {
    setBusy(kind)
    setStreaming('')
    try {
      const next = await streamTurn(id, body, (say) => setStreaming((t) => (t ? `${t} ${say}` : say)))
      setS(next)
      return true
    } catch (e) {
      toast((e as Error).message, 'error')
      return false
    } finally {
      setStreaming('')
      setBusy(null)
      boxRef.current?.focus()
    }
  }

  const send = async (hint: boolean) => {
    if (!s || busy) return
    if (!hint && !text.trim()) return
    if (await turn({ text: hint ? '' : text, hint }, hint ? 'hint' : 'reply')) {
      if (!hint) onType('')
    }
  }

  // A new chat interview: the interviewer opens as soon as the room loads.
  const opened = useRef(false)
  useEffect(() => {
    if (!s || s.mode === 'video' || s.messages.length || s.feedback || opened.current) return
    opened.current = true
    void turn({ opening: true }, 'reply')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s])

  const getFeedback = async (confirmed = false): Promise<boolean> => {
    if (!s) return false
    if (!confirmed && !s.done && !window.confirm('End the interview now and get your feedback?')) return false
    setBusy('feedback')
    try {
      setS(await request<Session>(`/api/interviews/${id}/feedback`, { method: 'POST' }))
      writeDraft(id, '')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return true
    } catch (e) {
      toast((e as Error).message, 'error')
      return false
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

  // Face-to-face rounds run in the call screen until the debrief is written.
  if (s.mode === 'video' && !s.feedback) {
    return <VideoRoom s={s} setS={setS} onFeedback={() => getFeedback(true)} feedbackBusy={busy === 'feedback'} />
  }

  const Icon = KIND_ICON[s.kind]
  const stages = STAGES[s.kind]
  const stageIdx = Math.max(0, stages.findIndex((x) => x.id === stageOf(s)))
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

      {!s.feedback && (
        <ol className="vr-stages chat-stages" aria-label="Interview stages">
          {stages.map((x, i) => (
            <li key={x.id} className={i < stageIdx ? 'done' : i === stageIdx ? 'on' : ''} aria-current={i === stageIdx ? 'step' : undefined}><span>{x.label}</span></li>
          ))}
        </ol>
      )}

      {s.feedback && <Report s={s} feedback={s.feedback} elapsed={elapsed} />}

      <section className={`chat ${s.feedback ? 'past' : ''}`} aria-label="Transcript">
        {s.feedback && <h2 className="chat-h">Transcript</h2>}
        <ol className="msgs">
          {s.messages.map((m, i) => (
            <li key={i} className={`msg ${m.role} ${m.hint ? 'hint' : ''}`}>
              {m.role === 'interviewer' && <span className="msg-av" aria-hidden="true"><MicIcon /></span>}
              <div className="msg-body">
                <span className="msg-who">{m.role === 'interviewer' ? INTERVIEWER_NAMES[s.style ?? 'balanced'] : 'You'}</span>
                {m.hint ? <p className="msg-p hint-note">Asked for a hint</p> : <MessageText text={m.text} />}
                {m.show && <div className="msg-show"><MessageText text={m.show} /></div>}
              </div>
            </li>
          ))}
          {(busy === 'reply' || busy === 'hint') && (
            <li className="msg interviewer pending" aria-live="polite">
              <span className="msg-av" aria-hidden="true"><MicIcon /></span>
              <div className="msg-body">
                <span className="msg-who">{INTERVIEWER_NAMES[s.style ?? 'balanced']}</span>
                {streaming ? <p className="msg-p">{streaming}</p> : <span className="typing" aria-label="The interviewer is thinking"><i /><i /><i /></span>}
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
  const toast = useToast()
  const [starting, setStarting] = useState<string | null>(null)
  const [prev, setPrev] = useState<number | null>(null)
  const avg = f.scores.reduce((n, x) => n + x.score, 0) / Math.max(1, f.scores.length)
  const weakest = [...f.scores].sort((a, b) => a.score - b.score)[0]
  const answers = s.messages.filter((m) => m.role === 'candidate' && !m.hint).length

  // Compare with the previous debriefed round of the same kind.
  useEffect(() => {
    request<SessionSummary[]>('/api/interviews')
      .then((list) => {
        const earlier = list.filter((x) => x.kind === s.kind && x.id !== s.id && x.score != null && x.startedAt < s.startedAt).sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0]
        setPrev(earlier?.score ?? null)
      })
      .catch(() => {})
  }, [s.id, s.kind, s.startedAt])

  const again = async (focus: string, key: string) => {
    setStarting(key)
    try {
      const next = await request<Session>('/api/interviews', { method: 'POST', body: JSON.stringify(againInput(s, focus)) })
      navigate(`/interviews/${next.id}`)
    } catch (e) {
      toast((e as Error).message, 'error')
      setStarting(null)
    }
  }

  const download = () => {
    const blob = new Blob([transcriptMarkdown(s)], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `interview-${s.kind}-${s.startedAt.slice(0, 10)}.md`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const voice = voiceSummary(s)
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
          <p className="rp-meta">
            {Math.round(elapsed / 60000)} min · {answers} {answers === 1 ? 'answer' : 'answers'} · average {avg.toFixed(1)} of 4
            {prev != null && (
              <span className={`rp-delta ${avg - prev > 0.05 ? 'up' : avg - prev < -0.05 ? 'down' : ''}`}>
                {avg - prev > 0.05 ? `▲ ${(avg - prev).toFixed(1)}` : avg - prev < -0.05 ? `▼ ${(prev - avg).toFixed(1)}` : 'Same'} vs your last {KINDS[s.kind].label.toLowerCase()} round
              </span>
            )}
          </p>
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

      {!!f.moments?.length && (
        <div className="rp-block moments">
          <h3>Answer by answer</h3>
          <ol className="rpm-list">
            {f.moments.map((m, i) => (
              <li key={i} className={`rpm ${m.rating}`}>
                <div className="rpm-top">
                  <span className="rpm-q">{m.question}</span>
                  <span className={`rpm-tag ${m.rating}`}>{m.rating === 'strong' ? 'Strong' : m.rating === 'ok' ? 'Okay' : 'Weak'}</span>
                </div>
                <p>{m.note}</p>
                {m.better && (
                  <details>
                    <summary>A stronger answer</summary>
                    <p className="rpm-better">{m.better}</p>
                  </details>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      {voice && (
        <div className="rp-block voice">
          <h3>How you sounded</h3>
          <dl className="rp-voice">
            <div>
              <dt>Pace</dt>
              <dd>{voice.wpm}<small> words a minute</small></dd>
              <p>{voice.wpm < 110 ? 'On the slow side. Fine while you think, but keep explanations moving.' : voice.wpm > 170 ? 'Fast. Slow down when you explain the key idea so it lands.' : 'A clear, comfortable pace.'}</p>
            </div>
            <div>
              <dt>Filler words</dt>
              <dd>{voice.fillers}<small> ({voice.fillersPerMin} a minute)</small></dd>
              <p>{voice.fillersPerMin > 6 ? 'Noticeable. A short silent pause sounds more confident than “um” or “like”.' : voice.fillersPerMin > 2 ? 'A few. Pausing instead of filling would tighten it.' : 'Very few. Your answers sound composed.'}</p>
            </div>
            {voice.waitSec != null && (
              <div>
                <dt>Before answering</dt>
                <dd>{voice.waitSec}<small> s on average</small></dd>
                <p>{voice.waitSec > 8 ? 'Long silences. Say what you’re thinking (“Let me think about the edge cases…”) so they can follow you.' : voice.waitSec < 1 ? 'Very quick. It’s fine to take a beat to structure your answer.' : 'A natural pause to collect your thoughts.'}</p>
              </div>
            )}
            <div>
              <dt>Longest answer</dt>
              <dd>{fmtClock(voice.longestSec * 1000)}</dd>
              <p>{voice.longestSec > 150 ? 'Long. Give the headline first, then the detail if they ask.' : 'Well sized for a spoken answer.'}</p>
            </div>
          </dl>
        </div>
      )}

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
        {weakest && weakest.score < 4 && (
          <button className="btn primary" onClick={() => void again(`${weakest.area}${weakest.note ? ` (${weakest.note})` : ''}`, 'focus')} disabled={!!starting}>
            {starting === 'focus' ? 'Setting up…' : <>Retake, focusing on {weakest.area.toLowerCase()}<ArrowRightIcon /></>}
          </button>
        )}
        <button className="btn" onClick={() => void again('', 'same')} disabled={!!starting}>{starting === 'same' ? 'Setting up…' : 'Same round again'}</button>
        <button className="btn" onClick={() => navigate('/interviews')}>Another round</button>
        <button className="btn" onClick={download}>Download transcript</button>
      </div>
    </section>
  )
}
