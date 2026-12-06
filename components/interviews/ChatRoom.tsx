'use client'

/**
 * Step 3 of 3, typed: the conversation with the interviewer, a countdown on
 * the server's clock, hints, and a composer that handles code. The camera
 * and microphone are required here too (the integrity rules are the same as
 * face to face); your camera shows in the corner, to you only. There is no
 * pause, and leaving keeps the clock running. Same lifecycle
 * as the face-to-face room: when time runs out the draft goes as the last
 * answer and the interviewer closes; a failed answer stays in the box and
 * re-sends with the same id (never twice); leaving cancels the reply.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import { live, newTurnId, tabId, takeOpening } from '@/components/interviews/live'
import type { LiveSession } from '@/components/interviews/live'
import { fmtClock, KIND_ICON, MessageText } from '@/components/interviews/parts'
import { streamTurn, TurnError } from '@/components/interviews/turnClient'
import type { TurnBody } from '@/components/interviews/turnClient'
import DeviceGuard from '@/components/interviews/integrity/DeviceGuard'
import { useRequiredDevices } from '@/components/interviews/integrity/useRequiredDevices'
import { useVision } from '@/components/interviews/integrity/useVision'
import { MicBars } from '@/components/interviews/checks'
import { useMicLevel, useOnline } from '@/components/interviews/useDevices'
import { ChevronLeft, CodeIcon, MicIcon, SendIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { INTERVIEWER_NAMES, KINDS, LEVELS, timeLeftMs } from '@/lib/interviews'
import type { ApiError } from '@/lib/api'

const draftKey = (id: string) => `interview-draft:${id}`
const store = {
  get(k: string) {
    try {
      return window.localStorage.getItem(k) ?? ''
    } catch {
      return ''
    }
  },
  set(k: string, v: string) {
    try {
      if (v) window.localStorage.setItem(k, v)
      else window.localStorage.removeItem(k)
    } catch {
      /* private mode: drafts are a convenience only */
    }
  },
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default function ChatRoom({ s, setS, offset, blocked: lostFullscreen, onEnd, onOtherTab }: {
  s: LiveSession
  setS: (s: LiveSession) => void
  offset: number
  blocked: boolean
  onEnd: () => void
  onOtherTab: () => void
}) {
  const navigate = useNavigate()
  const online = useOnline()
  const camRef = useRef<HTMLVideoElement>(null)
  const { mic, camError, micLost, device, retry, stopCamera } = useRequiredDevices(camRef)
  const level = useMicLevel(mic.stream, true)
  const levelRef = useRef(level)
  useEffect(() => {
    levelRef.current = level
  })
  useVision(camRef, { on: !camError, report: true, ctx: () => ({ interviewerSpeaking: false, level: levelRef.current }) })
  const blocked = lostFullscreen || Boolean(device)
  const [text, setText] = useState('')
  const [mono, setMono] = useState(false)
  const [busy, setBusy] = useState<null | 'reply' | 'hint'>(null)
  const [streaming, setStreaming] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const endRef = useRef<HTMLDivElement>(null)
  const boxRef = useRef<HTMLTextAreaElement>(null)
  const abort = useRef<AbortController | null>(null)
  /** The answer being sent and its id: re-sending the same text reuses the id. */
  const pending = useRef<{ text: string; turnId: string } | null>(null)
  const closingSent = useRef(false)
  const name = INTERVIEWER_NAMES[s.style ?? 'balanced']

  useEffect(() => setText(store.get(draftKey(s.id))), [s.id])
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => () => abort.current?.abort(), [])
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [s.messages.length, busy, streaming])
  // Grow the composer with its content, up to a limit set in CSS.
  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [text])

  const onType = (v: string) => {
    setText(v)
    store.set(draftKey(s.id), v)
  }

  const serverNow = now + offset
  const leftMs = timeLeftMs(s, serverNow)
  const timeUp = leftMs <= 0

  const waitForEarlier = useCallback(async (before: number) => {
    setError('Your earlier answer is still being answered. Waiting for it…')
    for (let i = 0; i < 60; i++) {
      await sleep(1500)
      const cur = await live.get(s.id).catch(() => null)
      if (cur && (cur.messages.length > before || cur.status !== 'live')) {
        setError(null)
        setS(cur)
        return
      }
    }
    setError(null)
  }, [s.id, setS])

  const turn = useCallback(async (body: TurnBody, kind: 'reply' | 'hint', turnId: string) => {
    setBusy(kind)
    setStreaming('')
    setError(null)
    abort.current?.abort()
    const ctl = new AbortController()
    abort.current = ctl
    const before = s.messages.length
    try {
      const next = await streamTurn(s.id, body, (say) => setStreaming((t) => (t ? `${t} ${say}` : say)), { tab: tabId(), turnId, signal: ctl.signal })
      setS(next)
      return true
    } catch (e) {
      const err = e as TurnError
      if (err.code === 'aborted') return false
      if (err.code === 'other_tab') onOtherTab()
      else if (err.code === 'time_up' || err.code === 'ended') {
        const cur = await live.get(s.id).catch(() => null)
        if (cur) setS(cur)
      } else if (err.code === 'busy') void waitForEarlier(before)
      else setError(err.message)
      return false
    } finally {
      setStreaming('')
      setBusy(null)
      boxRef.current?.focus()
    }
  }, [s.id, s.messages.length, setS, onOtherTab, waitForEarlier])

  // Open: the question prepared during the device check, or ask for it now.
  useEffect(() => {
    if (s.messages.length) return
    const t = setTimeout(async () => {
      const o = takeOpening(s.id)
      if (o && o.state !== 'failed') {
        setBusy('reply')
        o.said.forEach((x) => setStreaming((t2) => (t2 ? `${t2} ${x}` : x)))
        o.onSay = (x) => setStreaming((t2) => (t2 ? `${t2} ${x}` : x))
        const next = await o.done
        o.onSay = null
        setStreaming('')
        setBusy(null)
        if (next) setS(next)
        else setError(o.error || 'The interviewer couldn’t start. Try again.')
      } else void turn({ opening: true }, 'reply', '')
    }, 80)
    return () => clearTimeout(t)
    // Once, when the room opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const send = async (hint: boolean, final = false) => {
    if (busy || blocked) return
    if (!hint && !final && !text.trim()) return
    const answer = hint ? '' : text
    // The same answer again (after a failure) keeps its id, so it can't be answered twice.
    const turnId = pending.current && pending.current.text === answer ? pending.current.turnId : newTurnId()
    pending.current = { text: answer, turnId }
    if (await turn({ text: answer, hint, ...(final ? { final: true } : {}) }, hint ? 'hint' : 'reply', turnId)) {
      pending.current = null
      if (!hint) onType('')
    }
  }

  // Time's up: the draft goes as the last answer and the interviewer closes.
  useEffect(() => {
    if (!timeUp || closingSent.current || busy || blocked || !online || !s.messages.length) return
    closingSent.current = true
    void send(false, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeUp, busy, blocked, online, s.messages.length])

  const leave = () => {
    if (!window.confirm('Go to Interviews home? The interview stays open and you can rejoin it, but the clock keeps running while you’re away. Leaving is recorded in your report.')) return
    abort.current?.abort()
    stopCamera()
    navigate('/interviews')
  }
  const end = () => {
    if (!window.confirm('End the interview now and get your debrief?')) return
    abort.current?.abort()
    stopCamera()
    onEnd()
  }

  const Icon = KIND_ICON[s.kind]
  const answered = s.messages.some((m) => m.role === 'candidate')

  return (
    <div className="room wide chat-room">
      <div className="room-bar">
        <button className="rb-back" onClick={leave} aria-label="Go to Interviews home (the interview stays open, the clock keeps running)"><ChevronLeft /></button>
        <span className={`rb-icon ${s.kind}`}><Icon /></span>
        <span className="rb-title">
          <b>{KINDS[s.kind].label} · {s.jobTitle || s.topic}</b>
          <small>{s.kind === 'hr' ? 'Typed' : LEVELS[s.level]} · {name}</small>
        </span>
        <span className={`rb-clock ${timeUp ? 'over' : leftMs < 5 * 60_000 ? 'soon' : ''}`} aria-label={`Time left ${fmtClock(Math.max(0, leftMs))}`}>
          {fmtClock(Math.max(0, leftMs))}<small> left</small>
        </span>
        <span className={`chat-cam ${camError ? 'off' : ''}`} title="Your camera: only you see it">
          {!camError ? <video ref={camRef} autoPlay muted playsInline aria-label="Your camera" /> : <span>Camera off</span>}
          {mic.state === 'ok' && !micLost && <MicBars level={level} />}
        </span>
        <button className="btn sm" onClick={end} disabled={!!busy || !answered} title={answered ? undefined : 'Answer at least one question first'}>End & get feedback</button>
      </div>

      {!online && <div className="vr-banner bad" role="status">You’re offline. Your draft is kept: reconnect and send it.</div>}
      {timeUp && <div className="vr-banner" role="status">Time’s up. {name} is wrapping up the interview.</div>}

      <section className="chat" aria-label="Conversation">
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
          {busy && (
            <li className="msg interviewer pending" aria-live="polite">
              <span className="msg-av" aria-hidden="true"><MicIcon /></span>
              <div className="msg-body">
                <span className="msg-who">{name}</span>
                {streaming ? <p className="msg-p">{streaming}</p> : <span className="typing" aria-label={`${name} is thinking`}><i /><i /><i /></span>}
              </div>
            </li>
          )}
        </ol>
        <div ref={endRef} />
      </section>

      {error && (
        <div className="vr-failed chat-failed" role="alert">
          <p>{error}</p>
          {!error.startsWith('Your earlier') && (
            <div>
              {!s.messages.length
                ? <button className="btn primary sm" onClick={() => void turn({ opening: true }, 'reply', '')}>Try again</button>
                : <button className="btn primary sm" onClick={() => void send(false)} disabled={!text.trim() || !online}>Send it again</button>}
            </div>
          )}
        </div>
      )}

      {device && !lostFullscreen && <DeviceGuard device={device} why={device === 'camera' ? camError : null} onRetry={() => retry(device)} />}

      {!timeUp && (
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
            autoComplete="off"
            rows={3}
            disabled={blocked}
          />
          <div className="cp-bar">
            <button className={`cp-tool ${mono ? 'on' : ''}`} onClick={() => setMono((m) => !m)} aria-pressed={mono} title="Monospace, for writing code">
              <CodeIcon /> Code
            </button>
            {s.kind !== 'hr' && <button className="cp-tool" onClick={() => void send(true)} disabled={!!busy || !online}>Ask for a hint</button>}
            <span className="cp-tip">Ctrl + Enter to send</span>
            <button className="btn primary cp-send" onClick={() => void send(false)} disabled={!!busy || !text.trim() || !online}>
              {busy === 'reply' ? 'Sending…' : 'Send'}<SendIcon />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
