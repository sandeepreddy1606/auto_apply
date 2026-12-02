'use client'

/**
 * Step 3 of 3, face to face: the interviewer speaks (streamed: the first
 * sentence plays while the rest is written), you answer out loud; a pause,
 * Done or Space hands the turn back; Skip (or Space) stops the interviewer
 * mid-sentence. The stage bar shows where you are. A board shows what the
 * interviewer puts on screen, an editor opens when it's time to code (Python
 * and JavaScript run in the browser), and the transcript is a click away.
 *
 * The server owns the clock: the countdown uses its time, and when it runs
 * out whatever you've said goes as your last answer and the interviewer
 * closes. Every turn can be cancelled (leaving, ending) and has an id, so
 * sending a failed answer again never answers twice. The device check happens
 * before this screen (Readiness.tsx). Your camera never leaves the browser.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import CodeEditor, { LANGS } from '@/components/interviews/CodeEditor'
import type { Lang, LastRun } from '@/components/interviews/CodeEditor'
import { MicBars, PAUSES, prefs } from '@/components/interviews/checks'
import type { PauseKey } from '@/components/interviews/checks'
import { live, newTurnId, tabId, takeOpening } from '@/components/interviews/live'
import type { LiveSession, Opener } from '@/components/interviews/live'
import { fmtClock, MessageText } from '@/components/interviews/parts'
import { streamTurn, TurnError } from '@/components/interviews/turnClient'
import type { TurnBody } from '@/components/interviews/turnClient'
import { useMic, useMicLevel, useOnline } from '@/components/interviews/useDevices'
import { useVoiceIn, useVoiceOut } from '@/components/interviews/useSpeech'
import { AlertIcon, CodeIcon, SendIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { cannotPause, INTERVIEWER_NAMES, KINDS, MAX_PAUSE_MS, MAX_PAUSES, STAGES, stageOf, timeLeftMs } from '@/lib/interviews'
import type { ApiError } from '@/lib/api'
import type { VoiceStats } from '@/lib/interviews'

type Phase = 'speaking' | 'listening' | 'thinking' | 'idle'

/** What a real interviewer says while gathering their thoughts. */
const ACKS = ['Okay.', 'Got it.', 'Mm-hm.', 'Right.', 'I see.', 'Okay, thanks.']
/** Say an acknowledgement if the first sentence hasn't arrived by then. */
const ACK_AFTER_MS = 700

const codeKey = (id: string) => `interview-code:${id}`
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default function VideoRoom({ s, setS, offset, typedOnly, blocked: lostFullscreen, onEnd, onOtherTab }: {
  s: LiveSession
  setS: (s: LiveSession) => void
  /** Server clock minus this computer's clock (ms). */
  offset: number
  /** The candidate chose to type their answers. */
  typedOnly: boolean
  /** The interview is paused (full screen was left): the mic stays off. */
  blocked: boolean
  /** The candidate pressed End: the page asks for the debrief. */
  onEnd: () => void
  /** Another tab took the interview. */
  onOtherTab: () => void
}) {
  const navigate = useNavigate()
  const out = useVoiceOut()
  const heard = useVoiceIn()
  const mic = useMic()
  const online = useOnline()
  /** Paused by you, or by leaving full screen: the mic stays off and nothing is sent. */
  const paused = Boolean(s.pausedAt)
  const blocked = lostFullscreen || paused
  const [moreOpen, setMoreOpen] = useState(false)
  const [typing, setTyping] = useState(false)
  const [pauseBusy, setPauseBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [micOn, setMicOn] = useState(!typedOnly)
  const level = useMicLevel(typedOnly ? null : mic.stream, micOn)
  const [camOn, setCamOn] = useState(true)
  const [camError, setCamError] = useState<string | null>(null)
  const [pause, setPause] = useState<PauseKey>('normal')
  const [typed, setTyped] = useState('')
  /** The interviewer's words as they stream in (captions). */
  const [caption, setCaption] = useState('')
  const [note, setNote] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const [code, setCodeState] = useState('')
  const [lang, setLangState] = useState<Lang>('Python')
  const [lastRun, setLastRun] = useState<LastRun | null>(null)
  const [transcriptOpen, setTranscriptOpen] = useState(false)
  /** An answer that didn't reach the interviewer, kept (with its id) so it can be sent again. */
  const [failed, setFailed] = useState<{ body: TurnBody; turnId: string; error: string; after?: () => void } | null>(null)
  const sentCode = useRef('')
  const sentRun = useRef<LastRun | null>(null)
  const lastAck = useRef('')
  const listenedAt = useRef(0)
  /** The current reply was skipped or interrupted: don't speak the rest of it. */
  const cut = useRef(false)
  /** The turn being streamed, so an answer given after Skip waits for it. */
  const inflight = useRef<Promise<unknown> | null>(null)
  const abort = useRef<AbortController | null>(null)
  const closingSent = useRef(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const cam = useRef<MediaStream | null>(null)
  const micOnRef = useRef(micOn)
  const blockedRef = useRef(blocked)
  useEffect(() => {
    micOnRef.current = micOn
    blockedRef.current = blocked
  }, [micOn, blocked])
  const name = INTERVIEWER_NAMES[s.style ?? 'balanced']

  // Remembered per browser: pause length, language, the code draft.
  useEffect(() => {
    const p = prefs.get('interview-pause') as PauseKey
    if (p in PAUSES) setPause(p)
    const l = prefs.get('interview-lang') as Lang
    if ((LANGS as readonly string[]).includes(l)) setLangState(l)
    setCodeState(prefs.get(codeKey(s.id)))
  }, [s.id])
  const setCode = (v: string) => {
    setCodeState(v)
    prefs.set(codeKey(s.id), v)
  }
  const setLang = (l: Lang) => {
    setLangState(l)
    prefs.set('interview-lang', l)
  }

  const interviewer = s.messages.filter((m) => m.role === 'interviewer')
  const last = interviewer[interviewer.length - 1]
  const board = [...interviewer].reverse().find((m) => m.show)?.show ?? ''
  const cue = [...interviewer].reverse().find((m) => m.editor)?.editor
  const [editorOpen, setEditorOpen] = useState(cue === 'open')
  useEffect(() => {
    if (cue === 'open') setEditorOpen(true)
    if (cue === 'closed') setEditorOpen(false)
  }, [cue, interviewer.length])

  // The clock runs on the server's time.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const serverNow = now + offset
  const leftMs = timeLeftMs(s, serverNow)
  const elapsed = Math.max(0, s.minutes * 60_000 - leftMs)
  const timeUp = leftMs <= 0
  const soon = !timeUp && leftMs <= 5 * 60_000

  // Camera: shown to you only, never sent anywhere.
  useEffect(() => {
    let cancelled = false
    if (!camOn) {
      cam.current?.getTracks().forEach((t) => t.stop())
      cam.current = null
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError('This browser can’t show your camera.')
      return
    }
    if (cam.current) {
      if (videoRef.current) videoRef.current.srcObject = cam.current
      return
    }
    navigator.mediaDevices
      .getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false })
      .then((st) => {
        if (cancelled) return st.getTracks().forEach((t) => t.stop())
        cam.current = st
        setCamError(null)
        if (videoRef.current) videoRef.current.srcObject = st
      })
      .catch(() => {
        setCamError('Camera is off or blocked.')
        setCamOn(false)
      })
    return () => {
      cancelled = true
    }
  }, [camOn])

  // Leaving the room stops everything: the reply being streamed, the voice, the mic, the camera.
  useEffect(() => () => {
    abort.current?.abort()
    cam.current?.getTracks().forEach((t) => t.stop())
  }, [])

  // Closing the tab mid-interview asks first.
  const answered = s.messages.some((m) => m.role === 'candidate')
  useEffect(() => {
    if (!answered) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [answered])

  /** Hand the floor to the candidate: open the mic (if on) and start the answer clock. */
  const listen = useCallback(() => {
    setPhase('listening')
    listenedAt.current = Date.now()
    if (micOnRef.current && !blockedRef.current && heard.supported) heard.start()
    // heard is a stable hook object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heard.supported])

  /** While the interviewer talks the mic is closed, so it never hears the interviewer's own voice. */
  const micWhileSpeaking = useCallback(() => {
    heard.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** The interviewer finished talking: your turn. */
  const afterSpeech = useCallback(() => {
    if (cut.current) return
    listen()
  }, [listen])

  /** Stop the interviewer mid-sentence (Skip or Space) and listen. */
  const interrupt = useCallback(() => {
    cut.current = true
    out.stop()
    setPhase('listening')
    listenedAt.current = Date.now()
    if (micOnRef.current && !blockedRef.current && heard.supported) heard.start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heard.supported])

  /** Speak a whole line (rejoining, repeat), then listen. */
  const sayAll = useCallback(
    async (text: string) => {
      cut.current = false
      micWhileSpeaking()
      setPhase('speaking')
      setCaption(text)
      await out.speak(text)
      afterSpeech()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [micWhileSpeaking, afterSpeech],
  )

  /** The reply arrived: show it, and hand over to the page when the interview is over. */
  const settle = useCallback(
    async (next: LiveSession) => {
      if (next.status === 'live') {
        setS(next)
        await out.idle()
        afterSpeech()
        return
      }
      // Over (the interviewer closed, or time ran out): let the last words finish first.
      heard.stop()
      await out.idle()
      setPhase('idle')
      setS(next)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setS, afterSpeech],
  )

  /** The server was still answering an earlier copy of this answer (a refresh mid-reply): wait for it. */
  const awaitEarlierReply = useCallback(async (before: number) => {
    setPhase('thinking')
    setNote('Your earlier answer is still being answered. Waiting for it…')
    for (let i = 0; i < 60; i++) {
      await sleep(1500)
      const cur = await live.get(s.id).catch(() => null)
      if (cur && (cur.messages.length > before || cur.status !== 'live')) {
        setNote('')
        if (cur.status !== 'live') return setS(cur)
        setS(cur)
        const lastMsg = cur.messages.at(-1)
        if (lastMsg?.role === 'interviewer') await sayAll(lastMsg.text)
        return
      }
    }
    setNote('')
    listen()
  }, [s.id, setS, sayAll, listen])

  /**
   * Run one streamed turn: speak sentences as they arrive, keep captions in
   * step, then listen. `ack` plays a short acknowledgement if the reply is slow.
   */
  const runTurn = useCallback(
    async (body: TurnBody, ack: boolean, turnId: string) => {
      heard.stop()
      out.stop()
      cut.current = false
      setFailed(null)
      setNote('')
      setPhase('thinking')
      setCaption('')
      let got = false
      const before = s.messages.length
      const ackTimer = ack
        ? setTimeout(() => {
          if (got || cut.current) return
          const pick = ACKS.filter((a) => a !== lastAck.current)[Math.floor(Math.random() * (ACKS.length - 1))]
          lastAck.current = pick
          out.enqueue(pick)
        }, ACK_AFTER_MS)
        : null
      abort.current?.abort()
      const ctl = new AbortController()
      abort.current = ctl
      const turn = streamTurn(s.id, body, (sentence) => {
        if (!got) micWhileSpeaking()
        got = true
        if (cut.current) return
        setPhase('speaking')
        setCaption((t) => (t ? `${t} ${sentence}` : sentence))
        out.enqueue(sentence)
      }, { tab: tabId(), turnId, signal: ctl.signal })
      inflight.current = turn
      try {
        const next = await turn
        // A retry of a turn that had already gone through: nothing streamed, so say the saved reply.
        if (!got && next.messages.length > before) {
          const said = next.messages.at(-1)
          if (said?.role === 'interviewer') {
            setPhase('speaking')
            setCaption(said.text)
            micWhileSpeaking()
            out.enqueue(said.text)
          }
        }
        await settle(next)
        return true
      } catch (e) {
        out.stop()
        heard.stop()
        const err = e as TurnError
        if (err.code === 'aborted') return false
        if (err.code === 'other_tab') {
          setPhase('idle')
          onOtherTab()
          return false
        }
        if (err.code === 'time_up' || err.code === 'ended') {
          const cur = await live.get(s.id).catch(() => null)
          if (cur) setS(cur)
          return false
        }
        if (err.code === 'busy') {
          void awaitEarlierReply(before)
          return false
        }
        // Keep the answer: it can be sent again (same id, so never twice).
        setFailed({ body, turnId, error: err.message })
        setPhase('idle')
        return false
      } finally {
        if (ackTimer) clearTimeout(ackTimer)
        if (inflight.current === turn) inflight.current = null
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.id, s.messages.length, micWhileSpeaking, settle, onOtherTab, awaitEarlierReply, setS],
  )

  /** Play the opening prepared during the device check (or fetch it now). */
  const playOpener = useCallback(async (o: Opener) => {
    cut.current = false
    setPhase(o.said.length ? 'speaking' : 'thinking')
    let started = false
    const play = (x: string) => {
      if (!started) micWhileSpeaking()
      started = true
      if (cut.current) return
      setPhase('speaking')
      setCaption((t) => (t ? `${t} ${x}` : x))
      out.enqueue(x)
    }
    o.said.forEach(play)
    o.onSay = play
    inflight.current = o.done
    const next = await o.done
    o.onSay = null
    inflight.current = null
    if (!next) {
      setPhase('idle')
      setFailed({ body: { opening: true }, turnId: '', error: o.error || 'Please try again.' })
      return
    }
    await settle(next)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [micWhileSpeaking, settle])

  // Begin: the opening, or the last question again when rejoining.
  // (A short timer, so a development double-mount doesn't start it twice.)
  useEffect(() => {
    const t = setTimeout(() => {
      if (!s.messages.length) {
        const o = takeOpening(s.id)
        if (o && o.state !== 'failed') void playOpener(o)
        else void runTurn({ opening: true }, false, '')
      } else {
        const lastMsg = s.messages.at(-1)!
        if (lastMsg.role === 'interviewer') void sayAll(lastMsg.text)
        else listen()
      }
    }, 80)
    return () => clearTimeout(t)
    // Once, when the room opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Send what was said (and typed, and coded, and what the code printed) as the answer. */
  const send = useCallback(
    async (opts: { hint?: boolean; final?: boolean } = {}) => {
      if ((phase === 'thinking' && !opts.final) || !online) return
      // Answered after skipping: let the skipped reply finish saving first.
      if (inflight.current) {
        setPhase('thinking')
        await inflight.current.catch(() => {})
      }
      const h = heard.take()
      const spoken = [h.text, typed.trim()].filter(Boolean).join(' ')
      const fresh = lastRun && lastRun.code === code && lastRun.lang === lang ? lastRun : null
      const newRun = Boolean(fresh && fresh !== sentRun.current)
      const withCode = editorOpen && code.trim() !== '' && (code !== sentCode.current || newRun)
      const codeToSend = withCode ? `// ${lang}\n${code}` : ''
      const run = withCode && fresh ? fresh.result.output : ''
      if (!opts.hint && !opts.final && !spoken && !codeToSend) {
        listen()
        return
      }
      let voice: VoiceStats | null = h.text ? h.stats : null
      if (voice && h.firstAt && listenedAt.current) voice = { ...voice, wait: Math.max(0, (h.firstAt - listenedAt.current) / 1000) }
      setTyped('')
      const body: TurnBody = {
        text: opts.hint ? '' : spoken, hint: Boolean(opts.hint), code: opts.hint ? '' : codeToSend, run: opts.hint ? '' : run, voice,
        ...(opts.final ? { final: true } : {}),
      }
      const after = () => {
        if (codeToSend) sentCode.current = code
        if (fresh) sentRun.current = fresh
      }
      const ok = await runTurn(body, !opts.hint && !opts.final && Boolean(spoken), newTurnId())
      if (ok) after()
      else setFailed((f) => (f ? { ...f, after } : f))
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, online, typed, editorOpen, code, lang, lastRun, runTurn, listen],
  )

  const resend = async () => {
    if (!failed) return
    const { body, turnId, after } = failed
    if (await runTurn(body, false, turnId)) after?.()
  }
  const discard = () => {
    setFailed(null)
    listen()
  }

  // Time's up: whatever has been said goes as the last answer, and the interviewer closes.
  useEffect(() => {
    if (!timeUp || closingSent.current || blocked || !online) return
    if (phase !== 'listening' && !(phase === 'idle' && failed && !('opening' in failed.body))) return
    closingSent.current = true
    setFailed(null)
    void send({ final: true })
  }, [timeUp, phase, blocked, online, failed, send])

  // A pause after speaking sends the answer, except while coding, offline or paused.
  const hasSpeech = Boolean(heard.final || heard.interim)
  useEffect(() => {
    if (phase !== 'listening' || !hasSpeech || editorOpen || !online || blocked) return
    const t = setTimeout(() => void send(), PAUSES[pause])
    return () => clearTimeout(t)
  }, [heard.lastHeard, phase, hasSpeech, editorOpen, send, pause, online, blocked])

  // Full screen left: the mic goes quiet until you're back.
  useEffect(() => {
    if (blocked) heard.stop()
    else if (phase === 'listening' && micOnRef.current && heard.supported) heard.start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocked])

  const toggleMic = useCallback(() => {
    setMicOn((on) => {
      const next = !on
      if (!next) heard.stop()
      else if (phase === 'listening' && heard.supported) heard.start()
      return next
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, heard.supported])

  const repeat = () => {
    if (last) void sayAll(last.text)
  }

  const startOver = () => {
    heard.take()
    setTyped('')
  }

  // Keyboard: Space = Done (or Skip while they talk), M = mute, R = repeat, T = transcript. Not while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.closest('input, textarea, select, [contenteditable="true"]') || (e.key === ' ' && t.closest('button')))) return
      if (e.ctrlKey || e.metaKey || e.altKey || blocked) return
      if (e.key === ' ' && phase === 'listening') {
        e.preventDefault()
        void send()
      } else if (e.key === ' ' && phase === 'speaking') {
        e.preventDefault()
        interrupt()
      } else if (e.key.toLowerCase() === 'm' && !typedOnly) toggleMic()
      else if (e.key.toLowerCase() === 'r' && phase !== 'thinking') repeat()
      else if (e.key.toLowerCase() === 't') setTranscriptOpen((x) => !x)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, send, toggleMic, interrupt, blocked, typedOnly])

  const stopAll = () => {
    abort.current?.abort()
    heard.stop()
    out.stop()
    cam.current?.getTracks().forEach((t) => t.stop())
  }

  const end = () => {
    if (!window.confirm('End the interview now and get your debrief?')) return
    stopAll()
    onEnd()
  }

  const leave = () => {
    if (answered && !window.confirm('Leave the call? The interview is kept, and the time you’re away isn’t counted. Rejoin it from Interviews.')) return
    stopAll()
    navigate('/interviews')
  }

  // ---------- pause ----------
  const whyNoPause = cannotPause(s, serverNow) ?? (phase === 'thinking' || phase === 'speaking' ? `Wait for ${name} to finish, then pause.` : null)
  const pauseNow = async () => {
    setPauseBusy(true)
    setNotice('')
    try {
      out.stop()
      heard.stop()
      setS(await live.pause(s.id))
    } catch (e) {
      const err = e as ApiError
      if (err.code === 'other_tab') onOtherTab()
      else setNotice(err.message)
    } finally {
      setPauseBusy(false)
    }
  }
  const resumeNow = useCallback(async () => {
    setPauseBusy(true)
    try {
      setS(await live.resume(s.id))
    } catch (e) {
      const err = e as ApiError
      if (err.code === 'other_tab') onOtherTab()
      else setNotice(err.message)
    } finally {
      setPauseBusy(false)
    }
  }, [s.id, setS, onOtherTab])
  const pauseLeft = s.pausedAt ? Math.max(0, MAX_PAUSE_MS - (serverNow - Date.parse(s.pausedAt))) : 0
  const pausesLeft = MAX_PAUSES - (s.pauses ?? 0)
  // A pause ends by itself at its limit.
  useEffect(() => {
    if (paused && pauseLeft <= 0 && !pauseBusy) void resumeNow()
  }, [paused, pauseLeft, pauseBusy, resumeNow])

  // ---------- the "More" menu ----------
  const moreRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!moreOpen) return
    const away = (e: PointerEvent) => {
      if (!moreRef.current?.contains(e.target as Node)) setMoreOpen(false)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMoreOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [moreOpen])

  const listeningNow = phase === 'listening' && heard.listening
  const stages = STAGES[s.kind]
  const stageIdx = Math.max(0, stages.findIndex((x) => x.id === stageOf(s)))
  const showSide = Boolean(board) || editorOpen || transcriptOpen
  /** Speaking works: typing is still there, behind "Type instead". */
  const voiceFirst = !typedOnly && heard.supported && micOn && !heard.error && mic.state === 'ok'
  const showTyping = !voiceFirst || typing || Boolean(typed)
  const shown = phase === 'speaking' ? caption : phase === 'idle' && !failed ? caption || last?.text || '' : ''
  const codeRound = s.kind === 'coding' || editorOpen || Boolean(cue)

  return (
    <div className={`vr ${showSide ? 'with-side' : ''}`}>
      <header className="vr-top">
        <span className="vr-title"><b>{KINDS[s.kind].label}</b> · {s.jobTitle || s.topic}</span>
        <ol className="vr-stages" aria-label="Interview stages">
          {stages.map((x, i) => (
            <li key={x.id} className={i < stageIdx ? 'done' : i === stageIdx ? 'on' : ''} aria-current={i === stageIdx ? 'step' : undefined}>
              <span>{x.label}</span>
            </li>
          ))}
        </ol>
        <span className="vr-top-right">
          <span className={`vr-clock ${timeUp ? 'over' : soon ? 'soon' : ''} ${paused ? 'paused' : ''}`} aria-label={`Time left ${fmtClock(Math.max(0, leftMs))} of ${s.minutes} minutes${paused ? ', paused' : ''}`} title={`${fmtClock(elapsed)} used`}>
            {fmtClock(Math.max(0, leftMs))}<small>{paused ? ' paused' : ' left'}</small>
          </span>
          <button className="vr-btn sm ghost" onClick={leave}>Leave</button>
        </span>
      </header>
      <p className="vr-stage-now" aria-hidden="true">{stages[stageIdx].label} · {stageIdx + 1} of {stages.length}</p>

      {!online && <div className="vr-banner bad" role="status"><AlertIcon /> You’re offline. Nothing is lost: reconnect and carry on.</div>}
      {timeUp && <div className="vr-banner" role="status">Time’s up. {name} is wrapping up the interview.</div>}
      {!timeUp && soon && !paused && <div className="vr-banner soft" role="status">{Math.ceil(leftMs / 60_000)} minute{Math.ceil(leftMs / 60_000) === 1 ? '' : 's'} left.</div>}
      {notice && <div className="vr-banner" role="alert">{notice} <button className="link-btn" onClick={() => setNotice('')}>Dismiss</button></div>}

      <div className="vr-main">
        <section className="vr-stage" aria-label="Video call">
          <Interviewer phase={paused ? 'idle' : phase} beat={out.beat} name={name} />
          <div className="vr-name">{name} · {s.kind === 'hr' ? 'Recruiter' : 'Interviewer'} · {paused ? 'paused' : phaseLabel(phase, listeningNow)}</div>
          <div className={`vr-self ${camOn && !camError ? '' : 'off'}`}>
            {camOn && !camError ? <video ref={videoRef} autoPlay muted playsInline /> : <span className="vr-self-off">You</span>}
            {micOn && mic.state === 'ok' && !typedOnly && <MicBars level={level} />}
            {(!micOn || typedOnly) && <span className="vr-muted">{typedOnly ? 'Typing' : 'Muted'}</span>}
          </div>
        </section>

        {showSide && (
          <aside className="vr-side">
            {board && (
              <section className="vr-board" aria-label="On your screen">
                <h2>On screen</h2>
                <div className="vr-board-body"><MessageText text={board} /></div>
              </section>
            )}
            {editorOpen && (
              <CodeEditor
                code={code}
                setCode={setCode}
                lang={lang}
                setLang={setLang}
                lastRun={lastRun}
                onRan={setLastRun}
                placeholder={`Write your ${lang} here. Talk through it as you go; press Done when you want ${name} to look.`}
              />
            )}
            {transcriptOpen && (
              <section className="vr-transcript" aria-label="Transcript">
                <div className="vr-ed-bar">
                  <h2>Transcript</h2>
                  <button className="link-btn" onClick={() => setTranscriptOpen(false)}>Hide</button>
                </div>
                <ol>
                  {s.messages.map((m, i) => (
                    <li key={i} className={m.role}>
                      <b>{m.role === 'interviewer' ? name : 'You'}</b>
                      {m.hint ? <p className="msg-p hint-note">Asked for a hint</p> : <MessageText text={m.text} />}
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </aside>
        )}
      </div>

      <div className="vr-captions" aria-live="polite">
        {failed ? (
          <div className="vr-failed" role="alert">
            <p><b>{'opening' in failed.body ? `${name} couldn’t start the interview.` : `Your answer didn’t reach ${name}.`}</b> {failed.error}</p>
            <div>
              <button className="btn primary sm" onClick={() => void resend()} disabled={!online}>{'opening' in failed.body ? 'Try again' : 'Send it again'}</button>
              {!('opening' in failed.body) && <button className="btn sm" onClick={discard}>Discard and answer again</button>}
            </div>
          </div>
        ) : shown ? (
          <p className="vr-cap-them">{shown}</p>
        ) : phase === 'thinking' ? (
          <p className="vr-cap-wait">{note || `${name} is thinking…`}</p>
        ) : (
          <p className="vr-cap-you">
            {hasSpeech ? <>{heard.final} <span>{heard.interim}</span></> : voiceFirst ? 'Listening… answer out loud.' : 'Type your answer below.'}
          </p>
        )}
        {heard.error && !typedOnly && <p className="vr-cap-err">{heard.error}</p>}
        {phase === 'listening' && (hasSpeech || typed) && (
          <p className="vr-cap-hint">
            {editorOpen ? `Press Done when you want ${name} to look.` : voiceFirst && !typed ? `Sends after a ${(PAUSES[pause] / 1000).toFixed(1)} s pause.` : 'Press Enter to send.'}{' '}
            <button className="link-btn" onClick={startOver}>Start over</button>
          </p>
        )}
        {phase !== 'thinking' && !failed && !timeUp && (
          showTyping ? (
            <form className="vr-type" onSubmit={(e) => { e.preventDefault(); void send() }}>
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={voiceFirst ? 'Type a name, a number or a correction…' : 'Type your answer…'}
                aria-label="Type your answer"
                maxLength={6000}
                autoFocus={typing}
                disabled={blocked}
              />
              <button className="btn sm" disabled={!typed.trim() || !online || blocked} aria-label="Send"><SendIcon /></button>
            </form>
          ) : (
            <button className="link-btn vr-type-link" onClick={() => setTyping(true)}>Type instead</button>
          )
        )}
      </div>

      <nav className="vr-controls" aria-label="Call controls">
        {!typedOnly && <button className={`vr-btn ${micOn ? '' : 'off'}`} onClick={toggleMic} aria-pressed={!micOn} disabled={!heard.supported}>{micOn ? 'Mute' : 'Unmute'}</button>}
        {codeRound && (
          <button className={`vr-btn ${editorOpen ? 'on' : ''}`} onClick={() => setEditorOpen(!editorOpen)} aria-pressed={editorOpen}><CodeIcon /> Code</button>
        )}
        {s.kind !== 'hr' && <button className="vr-btn" onClick={() => void send({ hint: true })} disabled={phase === 'thinking' || phase === 'speaking' || !online || timeUp || blocked}>Hint</button>}
        {phase === 'speaking' && <button className="vr-btn" onClick={interrupt}>Skip</button>}
        <button className="vr-btn" onClick={() => void pauseNow()} disabled={Boolean(whyNoPause) || pauseBusy} title={whyNoPause ?? `Stop the clock for up to 5 minutes (${pausesLeft} left)`}>Pause</button>
        <div className="vr-more" ref={moreRef}>
          <button className={`vr-btn ${moreOpen ? 'on' : ''}`} aria-haspopup="menu" aria-expanded={moreOpen} onClick={() => setMoreOpen((o) => !o)}>More</button>
          {moreOpen && (
            <div className="vr-menu" role="menu" aria-label="More controls">
              <button role="menuitem" onClick={() => { setMoreOpen(false); repeat() }} disabled={phase === 'thinking' || !last}>Repeat the question <kbd>R</kbd></button>
              <button role="menuitemcheckbox" aria-checked={transcriptOpen} onClick={() => { setMoreOpen(false); setTranscriptOpen(!transcriptOpen) }}>{transcriptOpen ? 'Hide' : 'Show'} the transcript <kbd>T</kbd></button>
              <button role="menuitemcheckbox" aria-checked={camOn} onClick={() => { setMoreOpen(false); setCamOn(!camOn) }}>Turn camera {camOn ? 'off' : 'on'}</button>
            </div>
          )}
        </div>
        <button className="btn primary vr-done" onClick={() => void send()} disabled={phase !== 'listening' || !online || timeUp || blocked}>Done<SendIcon /></button>
        <button className="vr-btn end" onClick={end} disabled={!answered} title={answered ? undefined : 'Answer at least one question first, or Leave'}>End</button>
      </nav>

      {paused && !lostFullscreen && (
        <div className="iv-guard" role="alertdialog" aria-modal="true" aria-labelledby="pause-h">
          <div className="iv-guard-card">
            <h2 id="pause-h">Paused</h2>
            <p className="iv-pause-clock">{fmtClock(pauseLeft)}</p>
            <p>The interview clock is stopped. It carries on by itself when this pause runs out.{pausesLeft > 0 ? ` ${pausesLeft} pause${pausesLeft === 1 ? '' : 's'} left after this one.` : ' This was your last pause.'}</p>
            <button className="btn primary" onClick={() => void resumeNow()} disabled={pauseBusy}>{pauseBusy ? 'Resuming…' : 'Resume the interview'}</button>
          </div>
        </div>
      )}
    </div>
  )
}

function phaseLabel(p: Phase, live: boolean): string {
  if (p === 'speaking') return 'speaking'
  if (p === 'thinking') return 'thinking'
  if (p === 'listening') return live ? 'listening' : 'waiting for you'
  return 'in the call'
}

/**
 * The interviewer, as a voice orb: it breathes while waiting, glows and
 * pulses with the words while speaking, turns while thinking, and holds a
 * steady ring while listening to you.
 */
function Interviewer({ phase, beat, name }: { phase: Phase; beat: number; name: string }) {
  return (
    <div className={`vr-orb ${phase}`} aria-hidden="true">
      <span className="vr-orb-ring r2" />
      <span className="vr-orb-ring r1" />
      <span key={phase === 'speaking' ? beat % 2 : 'still'} className="vr-orb-core">
        <span className="vr-orb-initial">{name.slice(0, 1)}</span>
      </span>
    </div>
  )
}
