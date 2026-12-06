'use client'

/**
 * One interview, from the device check to the report. What shows follows the
 * session's status (lib/interviews/lifecycle.ts):
 *
 *   ready / live    the readiness check (Readiness.tsx), then the room
 *                   (VideoRoom or ChatRoom) once you press Start or Rejoin
 *   ended / expired the interview is over: get the debrief
 *   scoring         the debrief is being written (checks back by itself)
 *   failed          the debrief failed: try again
 *   completed       the report and the transcript
 *   abandoned       set up but never started
 *
 * While you're in the room: a heartbeat every 20 s (presence, and proof the
 * integrity monitor is running), the room's rules (integrity/useRoomGuards:
 * focus, clipboard, shortcuts, screens), full screen and a single screen are
 * required (the interview is blocked until you're back; the clock keeps
 * running), and if another tab takes the interview this one stops and offers
 * to take it back. Everything observed goes to the integrity log.
 */
import { use, useCallback, useEffect, useRef, useState } from 'react'

import { useAuth } from '@/components/AuthProvider'
import ChatRoom from '@/components/interviews/ChatRoom'
import InProgress from '@/components/interviews/InProgress'
import IntegrityPanel from '@/components/interviews/IntegrityPanel'
import { monitor } from '@/components/interviews/integrity/monitor'
import { useRoomGuards } from '@/components/interviews/integrity/useRoomGuards'
import type { ActiveInterview } from '@/components/interviews/InProgress'
import { clockOffset, live } from '@/components/interviews/live'
import type { LiveSession } from '@/components/interviews/live'
import { MessageText } from '@/components/interviews/parts'
import Readiness, { useFullscreen } from '@/components/interviews/Readiness'
import Report from '@/components/interviews/Report'
import VideoRoom from '@/components/interviews/VideoRoom'
import { AlertIcon, ArrowRightIcon, CheckIcon, MicIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import PageHeader from '@/components/PageHeader'
import { useToast } from '@/components/Toast'
import type { ApiError } from '@/lib/api'
import { request } from '@/lib/api'
import { againInput, HEARTBEAT_MS, INTERVIEWER_NAMES, KINDS, statusOf } from '@/lib/interviews'
import type { Session } from '@/lib/interviews'

const DEBRIEF_STEPS = ['Reading the whole conversation', 'Scoring each skill', 'Reviewing your answers one by one', 'Picking what to practise next']

export default function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const navigate = useNavigate()
  const toast = useToast()
  const [s, setSession] = useState<LiveSession | null>(null)
  const [offset, setOffset] = useState(0)
  const [missing, setMissing] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [entered, setEntered] = useState(false)
  const [typedOnly, setTypedOnly] = useState(false)
  const [starting, setStarting] = useState(false)
  const [startError, setStartError] = useState<string | null>(null)
  const [otherTab, setOtherTab] = useState(false)
  const [asking, setAsking] = useState(false)
  /** A different interview is in progress: only one runs at a time. */
  const [other, setOther] = useState<ActiveInterview | null>(null)
  const fs = useFullscreen()
  const { status: auth } = useAuth()
  const owner = auth?.user?.role !== 'member'

  /** Every session from the server also resets the clock offset. */
  const setS = useCallback((next: LiveSession) => {
    setSession(next)
    if (next.serverNow) setOffset(clockOffset(next))
  }, [])

  const load = useCallback(() => {
    live.get(id)
      .then((x) => {
        setS(x)
        setLoadError(null)
      })
      .catch((e: ApiError) => (e.status === 404 ? setMissing(true) : setLoadError(e.message)))
  }, [id, setS])
  useEffect(load, [load])

  const st = s ? statusOf(s) : null
  const inRoom = entered && st === 'live'

  // Before joining: is another interview still in progress?
  const checkOther = useCallback(() => {
    request<{ active: ActiveInterview | null }>('/api/interviews/summary')
      .then((r) => setOther(r.active && r.active.id !== id ? r.active : null))
      .catch(() => {})
  }, [id])
  useEffect(() => {
    if (st === 'ready' && !entered) checkOther()
  }, [st, entered, checkOther])

  // The integrity monitor runs while you're in the room.
  useEffect(() => {
    if (!inRoom) return
    monitor.start(id)
    return () => monitor.stop()
  }, [inRoom, id])
  const guards = useRoomGuards(inRoom && !otherTab)

  // Heartbeat while in the room; it also notices when the server ended the interview.
  useEffect(() => {
    if (!inRoom) return
    const t = setInterval(() => {
      live.heartbeat(id, monitor.beat())
        .then((hb) => {
          setOffset(clockOffset(hb))
          if (hb.status !== 'live') setS(hb)
        })
        .catch((e: ApiError) => {
          if (e.code === 'other_tab') setOtherTab(true)
        })
    }, HEARTBEAT_MS)
    return () => clearInterval(t)
  }, [inRoom, id, setS])

  // Full screen is required in the room: each time it's left is an episode in the log.
  useEffect(() => {
    if (!inRoom) return
    if (fs.on) monitor.end('fullscreen')
    else monitor.begin('fullscreen', 'browser.fullscreen_exit')
  }, [fs.on, inRoom])

  // The interview is over: leave full screen.
  useEffect(() => {
    if (st && st !== 'live' && st !== 'ready' && document.fullscreenElement) void document.exitFullscreen().catch(() => {})
  }, [st])

  // The debrief is being written: check back until it's done.
  useEffect(() => {
    if (st !== 'scoring') return
    const t = setInterval(() => live.get(id).then(setS).catch(() => {}), 2500)
    return () => clearInterval(t)
  }, [st, id, setS])

  const start = async (typed: boolean, takeover = false) => {
    setStarting(true)
    setStartError(null)
    try {
      setS(await live.begin(id, takeover))
      setTypedOnly(typed)
      setOtherTab(false)
      setEntered(true)
    } catch (e) {
      const err = e as ApiError
      if (err.code === 'other_tab') setOtherTab(true)
      else if (err.code === 'in_progress') checkOther()
      else setStartError(err.message)
    } finally {
      setStarting(false)
    }
  }

  const askDebrief = async () => {
    setAsking(true)
    try {
      setS(await live.debrief(id))
    } catch (e) {
      const err = e as ApiError
      if (err.code === 'other_tab') setOtherTab(true)
      else toast(err.message, 'error')
      const cur = await live.get(id).catch(() => null)
      if (cur) setS(cur)
    } finally {
      setAsking(false)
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
  if (loadError && !s) {
    return (
      <div>
        <PageHeader title="Interview" backTo="/interviews" />
        <div className="card empty-state">
          <b>Couldn’t load this interview.</b>
          <p>{loadError}</p>
          <button className="btn" onClick={load}>Try again</button>
        </div>
      </div>
    )
  }
  if (!s || !st) return <div className="room"><p className="iv-muted">Loading the interview…</p></div>

  // ---------- before and during ----------
  if (st === 'ready' || st === 'live') {
    if (otherTab) {
      return (
        <Notice
          icon="alert"
          title="This interview is open in another tab"
          text="Only one tab can hold an interview, so the conversation can’t get mixed up. Use it here instead, and the other tab stops."
        >
          <button className="btn primary" onClick={() => void start(typedOnly, true)} disabled={starting}>{starting ? 'Moving it here…' : 'Use it here'}</button>
          <button className="btn" onClick={() => navigate('/interviews')}>Back to interviews</button>
        </Notice>
      )
    }
    if (!entered && other) {
      return (
        <Notice
          icon="alert"
          title="Another interview is in progress"
          text="Only one interview runs at a time. Rejoin that one, or end it, and then start this one."
        >
          <InProgress a={other} onEnded={() => setOther(null)} />
        </Notice>
      )
    }
    if (!entered) return <Readiness s={s} rejoin={st === 'live'} onStart={(typed) => void start(typed)} starting={starting} startError={startError} />
    const room = s.mode === 'video'
      ? <VideoRoom s={s} setS={setS} offset={offset} typedOnly={typedOnly} blocked={!fs.on || guards.screens === 'many'} onEnd={() => void askDebrief()} onOtherTab={() => setOtherTab(true)} />
      : <ChatRoom s={s} setS={setS} offset={offset} blocked={!fs.on || guards.screens === 'many'} onEnd={() => void askDebrief()} onOtherTab={() => setOtherTab(true)} />
    return (
      <>
        {room}
        {guards.nudge && (
          <p className="iv-nudge" role="status">
            <AlertIcon />{guards.nudge}
            <button onClick={guards.clearNudge} aria-label="Dismiss">×</button>
          </p>
        )}
        {!fs.on ? (
          <div className="iv-guard" role="alertdialog" aria-modal="true" aria-labelledby="guard-h">
            <div className="iv-guard-card">
              <AlertIcon />
              <h2 id="guard-h">Full screen is required</h2>
              <p>The interview can’t continue outside full screen, and the clock keeps running. Return to carry on. Leaving full screen is recorded in your report.</p>
              <button className="btn primary" onClick={() => void fs.enter()}>Return to full screen</button>
            </div>
          </div>
        ) : guards.screens === 'many' && (
          <div className="iv-guard" role="alertdialog" aria-modal="true" aria-labelledby="screens-h">
            <div className="iv-guard-card">
              <AlertIcon />
              <h2 id="screens-h">Use one screen only</h2>
              <p>A second screen is connected. Disconnect it (or set your displays to show only this screen) to carry on. The clock keeps running, and this is recorded in your report.</p>
            </div>
          </div>
        )}
      </>
    )
  }

  // ---------- after ----------
  const answers = s.messages.filter((m) => m.role === 'candidate' && !m.hint).length
  const name = INTERVIEWER_NAMES[s.style ?? 'balanced']

  if (st === 'scoring') {
    return (
      <div className="room wide">
        <PageHeader title={`${KINDS[s.kind].label} · ${s.jobTitle || s.topic}`} backTo="/interviews" />
        <Scoring worker={s.worker} owner={owner} onRetry={() => void askDebrief()} />
      </div>
    )
  }

  if (st === 'completed' && s.feedback) {
    const elapsed = (s.endedAt ? Date.parse(s.endedAt) : Date.now()) - Date.parse(s.startedAt)
    return (
      <div className="room wide">
        <PageHeader title={`${KINDS[s.kind].label} · ${s.jobTitle || s.topic}`} backTo="/interviews" />
        <Report s={s} feedback={s.feedback} elapsed={elapsed} />
        <IntegrityPanel s={s} />
        <Transcript s={s} />
      </div>
    )
  }

  const heading =
    st === 'abandoned' ? 'This interview was never started'
      : st === 'expired' ? 'This interview expired'
        : st === 'failed' ? 'The debrief couldn’t be written'
          : s.endReason === 'time_up' ? 'Time’s up'
            : s.endReason === 'user_ended' ? 'You ended the interview'
              : 'Interview complete'
  const why =
    st === 'abandoned' ? 'It was set up but not started, so it was closed after a day.'
      : st === 'expired' ? `You left before it finished, so it was closed. ${answers ? 'Your answers are kept.' : ''}`
        : st === 'failed' ? (s.error || 'Something went wrong while writing it.')
          : `${name} has wrapped up.`
  return (
    <div className="room wide">
      <PageHeader title={`${KINDS[s.kind].label} · ${s.jobTitle || s.topic}`} backTo="/interviews" />
      <Notice icon={st === 'failed' || st === 'expired' || st === 'abandoned' ? 'alert' : 'check'} title={heading} text={why} inline>
        {answers > 0 && st !== 'abandoned' ? (
          <>
            <p className="iv-notice-more">Your debrief gives a verdict, a score for each skill, an answer-by-answer review and what to practise next.</p>
            <button className="btn primary" onClick={() => void askDebrief()} disabled={asking}>
              {asking ? 'Starting…' : st === 'failed' ? 'Try again' : 'Get my debrief'}<ArrowRightIcon />
            </button>
          </>
        ) : (
          <>
            <p className="iv-notice-more">No answers were given, so there’s nothing to score.</p>
            <SetUpAgain s={s} />
          </>
        )}
      </Notice>
      {st !== 'abandoned' && <IntegrityPanel s={s} />}
      {s.messages.length > 0 && <Transcript s={s} />}
    </div>
  )
}

function Notice({ icon, title, text, children, inline }: { icon: 'alert' | 'check'; title: string; text: string; children: React.ReactNode; inline?: boolean }) {
  return (
    <div className={inline ? '' : 'room wide'}>
      <section className={`iv-notice ${icon}`} role="status">
        <span className="iv-notice-icon" aria-hidden="true">{icon === 'alert' ? <AlertIcon /> : <CheckIcon />}</span>
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
          <div className="iv-notice-actions">{children}</div>
        </div>
      </section>
    </div>
  )
}

function SetUpAgain({ s }: { s: Session }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  return (
    <button
      className="btn primary"
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          const next = await request<Session>('/api/interviews', { method: 'POST', body: JSON.stringify(againInput(s)) })
          navigate(`/interviews/${next.id}`)
        } catch (e) {
          toast((e as Error).message, 'error')
          setBusy(false)
        }
      }}
    >
      {busy ? 'Setting up…' : 'Set up the same round'}<ArrowRightIcon />
    </button>
  )
}

function Scoring({ worker, owner, onRetry }: { worker?: 'ok' | 'down'; owner: boolean; onRetry: () => void }) {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setStep((n) => Math.min(DEBRIEF_STEPS.length - 1, n + 1)), 4500)
    return () => clearInterval(t)
  }, [])
  return (
    <section className="iv-scoring" role="status" aria-live="polite">
      <span className="iv-spin" aria-hidden="true" />
      <h2>Writing your debrief</h2>
      <ol>
        {DEBRIEF_STEPS.map((x, i) => (
          <li key={x} className={i < step ? 'done' : i === step ? 'on' : ''}>{i < step && <CheckIcon />}{x}</li>
        ))}
      </ol>
      <p>Usually under a minute. You can leave this page: it carries on, and the report appears here and in your history.</p>
      {worker === 'down' && (
        <div className="iv-scoring-warn" role="alert">
          <AlertIcon />
          <span>
            {owner
              ? <>The background worker that writes debriefs isn’t running, so this can’t finish yet. <button className="link-btn" onClick={() => navigate('/settings/setup')}>Check Settings → Setup</button></>
              : 'Debriefs are delayed right now. This one will finish once the service is back, or you can try again in a few minutes.'}
          </span>
          <button className="btn sm" onClick={onRetry}>Try again</button>
        </div>
      )}
    </section>
  )
}

function Transcript({ s }: { s: Session }) {
  const name = INTERVIEWER_NAMES[s.style ?? 'balanced']
  return (
    <section className="chat past" aria-labelledby="tr-h">
      <h2 id="tr-h" className="chat-h">Transcript</h2>
      <ol className="msgs">
        {s.messages.map((m, i) => (
          <li key={i} className={`msg ${m.role} ${m.hint ? 'hint' : ''}`}>
            {m.role === 'interviewer' && <span className="msg-av" aria-hidden="true"><MicIcon /></span>}
            <div className="msg-body">
              <span className="msg-who">{m.role === 'interviewer' ? name : 'You'}</span>
              {m.hint ? <p className="msg-p hint-note">Asked for a hint</p> : <MessageText text={m.text} />}
              {m.show && <div className="msg-show"><MessageText text={m.show} /></div>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
