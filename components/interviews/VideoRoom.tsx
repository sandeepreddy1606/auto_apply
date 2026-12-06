'use client'

/**
 * The interview, face to face, laid out like a real video call that fits the
 * window (nothing scrolls):
 *
 *   top bar   who you're with and the clock · the call's tools (home, share
 *             screen, code, chat, hint, more) · End. There is no mute, no
 *             camera-off and no pause: the camera and microphone stay on for
 *             the whole interview (if one stops, the interview waits for it),
 *             and the clock never stops
 *   stage     the interviewer (a voice orb), you in the corner; when you share
 *             your screen it takes the stage and the faces move to the corner
 *   dock      captions of what the interviewer says, your words as you speak,
 *             and the turn's own buttons (Skip while they talk, Done when
 *             you've answered)
 *   panel     what the interviewer put on screen (the problem), or the chat
 *             (the transcript, and a box to type in)
 *   code      when it's time to code, the editor takes the room and the call
 *             moves to the left column, like a pair-programming interview
 *
 * The interview's stages aren't shown: like a real interviewer, the AI moves
 * the conversation on by itself.
 *
 * The interviewer speaks (streamed: the first sentence plays while the rest is
 * written), you answer out loud; a pause, Done or Space hands the turn back.
 * The server owns the clock: when it runs out, whatever you've said goes as
 * your last answer and the interviewer closes. Every turn can be cancelled and
 * has an id, so sending a failed answer again never answers twice. Your camera
 * never leaves the browser; a shared screen goes to the interviewer only as a
 * snapshot with each answer.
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
import DeviceGuard from '@/components/interviews/integrity/DeviceGuard'
import { useRequiredDevices } from '@/components/interviews/integrity/useRequiredDevices'
import { useVision } from '@/components/interviews/integrity/useVision'
import { useMicLevel, useOnline } from '@/components/interviews/useDevices'
import { monitor } from '@/components/interviews/integrity/monitor'
import { useScreenShare } from '@/components/interviews/useScreenShare'
import { useVoiceIn, useVoiceOut } from '@/components/interviews/useSpeech'
import {
  AlertIcon, BulbIcon, CameraIcon, ChatIcon, CodeIcon, DotsIcon, HomeIcon, MicIcon, MicOffIcon, PhoneOffIcon, SendIcon, ShareScreenIcon, XIcon,
} from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { INTERVIEWER_NAMES, KINDS, timeLeftMs } from '@/lib/interviews'
import type { ApiError } from '@/lib/api'
import type { VoiceStats } from '@/lib/interviews'

type Phase = 'speaking' | 'listening' | 'thinking' | 'idle'
type Panel = 'board' | 'chat' | null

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
  /** Full screen was left: the interview waits, the mic stays off. */
  blocked: boolean
  /** The candidate ended the interview: the page asks for the debrief. */
  onEnd: () => void
  /** Another tab took the interview. */
  onOtherTab: () => void
}) {
  const navigate = useNavigate()
  const out = useVoiceOut()
  const heard = useVoiceIn()
  const online = useOnline()
  const screen = useScreenShare()
  /** The camera and microphone are required; if one stops, the interview waits until it's back. */
  const videoRef = useRef<HTMLVideoElement>(null)
  const { mic, camError, micLost, device, retry, stopCamera } = useRequiredDevices(videoRef)
  /** Out of full screen, a second screen, or a device stopped: nothing is heard or sent. */
  const blocked = lostFullscreen || Boolean(device)
  const [moreOpen, setMoreOpen] = useState(false)
  const [endOpen, setEndOpen] = useState(false)
  const [ending, setEnding] = useState(false)
  const [homeOpen, setHomeOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  /** Answers are spoken (speech to text), unless the candidate chose to type. The microphone is on either way. */
  const speechOn = !typedOnly
  const level = useMicLevel(mic.stream, true)
  const [pause, setPause] = useState<PauseKey>('normal')
  const [typed, setTyped] = useState('')
  /** The interviewer's words as they stream in (captions). */
  const [caption, setCaption] = useState('')
  const [note, setNote] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const [code, setCodeState] = useState('')
  const [lang, setLangState] = useState<Lang>('Python')
  const [lastRun, setLastRun] = useState<LastRun | null>(null)
  const [panel, setPanel] = useState<Panel>(null)
  /** An answer that didn't reach the interviewer, kept (with its id) so it can be sent again. */
  const [failed, setFailed] = useState<{ body: TurnBody; turnId: string; error: string; after?: () => void } | null>(null)
  const sentCode = useRef('')
  const sentRun = useRef<LastRun | null>(null)
  const lastAck = useRef('')
  const listenedAt = useRef(0)
  /** The current reply was skipped: don't speak the rest of it. */
  const cut = useRef(false)
  /** The turn being streamed, so an answer given after Skip waits for it. */
  const inflight = useRef<Promise<unknown> | null>(null)
  const abort = useRef<AbortController | null>(null)
  const closingSent = useRef(false)
  const chatEnd = useRef<HTMLLIElement>(null)
  const chatBox = useRef<HTMLInputElement>(null)
  const blockedRef = useRef(blocked)
  const phaseRef = useRef(phase)
  const levelRef = useRef(level)
  useEffect(() => {
    blockedRef.current = blocked
    phaseRef.current = phase
    levelRef.current = level
  })
  // Face checks on your camera (in this browser; frames are never sent).
  // The interviewer's own voice (and the short "Okay" while thinking) isn't someone else talking.
  useVision(videoRef, {
    on: !camError,
    report: true,
    ctx: () => ({ interviewerSpeaking: phaseRef.current === 'speaking' || phaseRef.current === 'thinking', level: levelRef.current }),
  })
  const name = INTERVIEWER_NAMES[s.style ?? 'balanced']
  const role = s.kind === 'hr' ? 'AI recruiter' : 'AI interviewer'

  // Remembered per browser: answer pause, language, captions, the code draft.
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
  const choosePause = (k: PauseKey) => {
    setPause(k)
    prefs.set('interview-pause', k === 'normal' ? '' : k)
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

  // Something new on screen (the problem, an example): show it.
  useEffect(() => {
    if (board) setPanel('board')
  }, [board])
  // Coding: the problem (or the chat) sits beside the editor.
  useEffect(() => {
    if (editorOpen) setPanel((p) => p ?? (board ? 'board' : 'chat'))
  }, [editorOpen, board])

  // The clock runs on the server's time.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const serverNow = now + offset
  const leftMs = timeLeftMs(s, serverNow)
  const timeUp = leftMs <= 0
  const soon = !timeUp && leftMs <= 5 * 60_000

  // Leaving the room stops everything: the reply being streamed, the voice, the mic, the camera.
  useEffect(() => () => abort.current?.abort(), [])

  // A failed screen share says why.
  useEffect(() => {
    if (screen.error) setNotice(screen.error)
  }, [screen.error])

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
    if (speechOn && !blockedRef.current && heard.supported) heard.start()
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
    if (speechOn && !blockedRef.current && heard.supported) heard.start()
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

  /** Send what was said (and typed, coded, run, and the shared screen) as the answer. */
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
      const snap = opts.hint ? null : screen.snapshot()
      setTyped('')
      const body: TurnBody = {
        text: opts.hint ? '' : spoken, hint: Boolean(opts.hint), code: opts.hint ? '' : codeToSend, run: opts.hint ? '' : run, voice,
        ...(opts.final ? { final: true } : {}),
        ...(snap ? { screen: snap.shot } : {}),
      }
      const after = () => {
        if (codeToSend) sentCode.current = code
        if (fresh) sentRun.current = fresh
        if (snap) screen.sent(snap.sig)
      }
      const ok = await runTurn(body, !opts.hint && !opts.final && Boolean(spoken), newTurnId())
      if (ok) after()
      else setFailed((f) => (f ? { ...f, after } : f))
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, online, typed, editorOpen, code, lang, lastRun, runTurn, listen, screen.snapshot, screen.sent],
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

  // Out of full screen, a second screen, or a device stopped: speech to text waits.
  useEffect(() => {
    if (blocked) heard.stop()
    else if (phase === 'listening' && speechOn && heard.supported) heard.start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocked])

  const repeat = () => {
    if (last) void sayAll(last.text)
  }

  const startOver = () => {
    heard.take()
    setTyped('')
  }

  /** Open a panel, or close it (closing the chat goes back to what's on screen). */
  const togglePanel = (p: Exclude<Panel, null>) => setPanel((cur) => (cur !== p ? p : p === 'chat' && board ? 'board' : null))

  // Keyboard: Space = Done (or Skip while they talk), R = repeat, T = chat. Not while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.closest('input, textarea, select, [contenteditable="true"]') || (e.key === ' ' && t.closest('button')))) return
      if (e.ctrlKey || e.metaKey || e.altKey || blocked || endOpen || homeOpen) return
      if (e.key === ' ' && phase === 'listening') {
        e.preventDefault()
        void send()
      } else if (e.key === ' ' && phase === 'speaking') {
        e.preventDefault()
        interrupt()
      } else if (e.key.toLowerCase() === 'r' && phase !== 'thinking') repeat()
      else if (e.key.toLowerCase() === 't') togglePanel('chat')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, send, interrupt, blocked, endOpen, homeOpen, board])

  const stopAll = () => {
    abort.current?.abort()
    heard.stop()
    out.stop()
    stopCamera()
    screen.stop()
  }

  /** End and get the debrief. */
  const endNow = () => {
    setEndOpen(false)
    stopAll()
    onEnd()
  }
  /** Leave for now: the interview is kept, and the time away isn't counted. */
  const leave = () => {
    stopAll()
    navigate('/interviews')
  }
  /** Nothing answered yet: close it altogether. */
  const cancelIt = async () => {
    setEnding(true)
    try {
      stopAll()
      await live.end(s.id)
      navigate('/interviews')
    } catch (e) {
      setNotice((e as Error).message)
      setEnding(false)
    }
  }

  // ---------- menus and dialogs: close on a click away or Escape ----------
  const moreRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!moreOpen && !endOpen && !homeOpen) return
    const away = (e: PointerEvent) => {
      if (moreOpen && !moreRef.current?.contains(e.target as Node)) setMoreOpen(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setMoreOpen(false)
      setEndOpen(false)
      setHomeOpen(false)
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [moreOpen, endOpen, homeOpen])

  // The chat follows the conversation.
  useEffect(() => {
    if (panel === 'chat') chatEnd.current?.scrollIntoView({ block: 'end' })
  }, [panel, s.messages.length])

  /** Speaking works: typing is still there, in the chat. */
  const voiceFirst = speechOn && heard.supported && !heard.error && mic.state === 'ok'
  // No voice (typed by choice, or the mic or speech didn't work): the chat is where you answer.
  const voiceReady = !typedOnly && heard.supported && !heard.error && mic.state === 'ok'
  useEffect(() => {
    if (!voiceReady && mic.state !== 'checking') setPanel((p) => p ?? 'chat')
  }, [voiceReady, mic.state])

  const codeRound = s.kind === 'coding' || editorOpen || Boolean(cue)
  const youTalking = phase === 'listening' && level > 0.08
  const presenting = Boolean(screen.stream)
  const listeningNow = phase === 'listening' && heard.listening

  // What the dock says.
  let who = ''
  let line = ''
  let sub: React.ReactNode = null
  if (phase === 'speaking') {
    who = name
    line = caption
  } else if (phase === 'thinking') {
    line = note || `${name} is thinking…`
  } else if (phase === 'listening') {
    who = 'You'
    if (hasSpeech) {
      line = heard.final
      sub = (
        <>
          {editorOpen ? `Press Done when you want ${name} to look.` : `Sends after a ${(PAUSES[pause] / 1000).toFixed(1)} s pause.`}{' '}
          <button className="link-btn" onClick={startOver}>Start over</button>
        </>
      )
    } else {
      line = voiceFirst ? (listeningNow ? 'Your turn. Answer out loud.' : 'Your turn.') : 'Your turn. Type your answer in the chat.'
      if (editorOpen) sub = `Talk through your code as you write it; press Done when you want ${name} to look.`
      else if (presenting) sub = `${name} sees a snapshot of your screen with your answer.`
    }
  } else if (!failed) {
    who = caption || last ? name : ''
    line = caption || last?.text || ''
  }

  const toolsDisabled = phase === 'thinking' || phase === 'speaking' || !online || timeUp || blocked
  const layout = editorOpen ? 'work' : panel ? 'side' : 'solo'

  return (
    <div className={`cr ${layout} ${presenting ? 'presenting' : ''}`}>
      <header className="cr-top">
        <div className="cr-id">
          <span className="cr-live" aria-hidden="true" />
          <span className="cr-title">
            <b>{KINDS[s.kind].label} interview</b>
            <small>with {name} · {role}</small>
          </span>
          <span
            className={`cr-clock ${timeUp ? 'over' : soon ? 'soon' : ''}`}
            role="timer"
            aria-label={`Time left ${fmtClock(Math.max(0, leftMs))} of ${s.minutes} minutes`}
          >
            {fmtClock(Math.max(0, leftMs))}<small>left</small>
          </span>
        </div>

        <nav className="cr-tools" aria-label="Call controls">
          <Tool label="Home" aria="Go to Interviews home (the interview stays open)" onClick={() => setHomeOpen(true)}><HomeIcon /></Tool>
          <Tool
            label={presenting ? 'Stop share' : 'Share'}
            aria={presenting ? 'Stop sharing your screen' : `Share your screen with ${name}`}
            on={presenting}
            onClick={() => {
              if (presenting) return screen.stop()
              // The browser's picker takes focus while it's open; after it closes, focus counts again.
              monitor.expectFocusChange()
              void screen.start().finally(() => monitor.expectFocusChange(1500))
            }}
            disabled={!screen.supported}
            title={screen.supported ? undefined : 'This browser can’t share a screen.'}
          >
            <ShareScreenIcon />
          </Tool>
          {codeRound && <Tool label="Code" aria="Code editor" pressed={editorOpen} on={editorOpen} onClick={() => setEditorOpen(!editorOpen)}><CodeIcon /></Tool>}
          <Tool label="Chat" aria="Chat and transcript (T)" pressed={panel === 'chat'} on={panel === 'chat'} onClick={() => togglePanel('chat')}><ChatIcon /></Tool>
          {s.kind !== 'hr' && (
            <Tool label="Hint" aria={`Ask ${name} for a hint`} onClick={() => void send({ hint: true })} disabled={toolsDisabled}><BulbIcon /></Tool>
          )}
          <div className="cr-more" ref={moreRef}>
            <Tool label="More" aria="More options" pressed={moreOpen} on={moreOpen} onClick={() => setMoreOpen((o) => !o)} popup><DotsIcon /></Tool>
            {moreOpen && (
              <div className="cr-menu" role="menu" aria-label="More options">
                <button role="menuitem" onClick={() => { setMoreOpen(false); repeat() }} disabled={phase === 'thinking' || !last}>
                  Repeat the question <kbd>R</kbd>
                </button>
                {board && (
                  <button role="menuitem" onClick={() => { setMoreOpen(false); setPanel('board') }}>Show what’s on screen</button>
                )}
                <div className="cr-menu-group" role="group" aria-label="Send my answer after a pause of">
                  <span>Send my answer after a pause of</span>
                  <div>
                    {(Object.keys(PAUSES) as PauseKey[]).map((k) => (
                      <button key={k} role="menuitemradio" aria-checked={pause === k} className={pause === k ? 'on' : ''} onClick={() => choosePause(k)}>
                        {(PAUSES[k] / 1000).toFixed(1)} s
                      </button>
                    ))}
                  </div>
                </div>
                <p className="cr-menu-keys"><kbd>Space</kbd> done or skip · <kbd>R</kbd> repeat · <kbd>T</kbd> chat</p>
              </div>
            )}
          </div>
        </nav>

        <button className="cr-end" onClick={() => setEndOpen(true)}><PhoneOffIcon /><span>End</span></button>
      </header>

      <div className="cr-toasts" aria-live="polite">
        {!online && <p className="cr-toast bad" role="status"><AlertIcon /> You’re offline. Nothing is lost: reconnect and carry on.</p>}
        {timeUp && <p className="cr-toast" role="status">Time’s up. {name} is wrapping up the interview.</p>}
        {!timeUp && soon && <p className="cr-toast soft" role="status">{Math.ceil(leftMs / 60_000)} minute{Math.ceil(leftMs / 60_000) === 1 ? '' : 's'} left.</p>}
        {notice && (
          <p className="cr-toast" role="alert">
            {notice}
            <button className="cr-toast-x" onClick={() => { setNotice(''); screen.clearError() }} aria-label="Dismiss"><XIcon /></button>
          </p>
        )}
      </div>

      <div className="cr-body">
        <section className="cr-stage" aria-label="Video call">
          {presenting ? (
            <div className="cr-tile main share">
              <video ref={screen.attach} autoPlay muted playsInline aria-label="Your shared screen" />
              <span className="cr-chip">
                <ShareScreenIcon /> You’re presenting · {name} sees a snapshot with each answer
                <button onClick={screen.stop}>Stop</button>
              </span>
            </div>
          ) : (
            <InterviewerTile phase={phase} beat={out.beat} name={name} role={role} />
          )}
          <div className="cr-pips">
            {presenting && <InterviewerTile phase={phase} beat={out.beat} name={name} role={role} small />}
            <div className={`cr-tile self ${camError ? 'off' : ''} ${youTalking ? 'talking' : ''}`}>
              {!camError ? <video ref={videoRef} autoPlay muted playsInline aria-label="Your camera" /> : <span className="cr-avatar" aria-hidden="true">You</span>}
              <span className="cr-chip">
                {micLost && <MicOffIcon />}
                You
                {mic.state === 'ok' && !micLost && <MicBars level={level} />}
              </span>
            </div>
          </div>
        </section>

        <div className={`cr-dock ${phase} ${failed ? 'failed' : ''}`} aria-live="polite">
          {failed ? (
            <div className="cr-failed" role="alert">
              <p><b>{'opening' in failed.body ? `${name} couldn’t start the interview.` : `Your answer didn’t reach ${name}.`}</b> {failed.error}</p>
              <div>
                <button className="btn primary sm" onClick={() => void resend()} disabled={!online}>{'opening' in failed.body ? 'Try again' : 'Send it again'}</button>
                {!('opening' in failed.body) && <button className="btn sm" onClick={discard}>Answer again</button>}
              </div>
            </div>
          ) : (
            <>
              <div className="cr-cap">
                {who && <b>{who}</b>}
                {line || (phase === 'listening' && hasSpeech) ? (
                  <p className={phase === 'thinking' ? 'wait' : ''}>
                    <span>
                      {line}
                      {phase === 'listening' && heard.interim && <span className="interim"> {heard.interim}</span>}
                    </span>
                  </p>
                ) : null}
                {sub && <small>{sub}</small>}
                {heard.error && !typedOnly && <small className="err">{heard.error}</small>}
              </div>
              {phase === 'speaking' && <button className="cr-skip" onClick={interrupt}>Skip<kbd>Space</kbd></button>}
              {phase === 'listening' && (
                <button className="btn primary cr-done" onClick={() => void send()} disabled={!online || timeUp || blocked}>
                  Done<SendIcon />
                </button>
              )}
            </>
          )}
        </div>

        {panel && (
          <aside className="cr-panel" aria-label={panel === 'board' ? 'On screen' : 'Chat'}>
            <div className="cr-tabs" role="tablist">
              {board && <button role="tab" aria-selected={panel === 'board'} className={panel === 'board' ? 'on' : ''} onClick={() => setPanel('board')}>On screen</button>}
              <button role="tab" aria-selected={panel === 'chat'} className={panel === 'chat' ? 'on' : ''} onClick={() => setPanel('chat')}>Chat</button>
              <button className="cr-tabs-x" onClick={() => setPanel(null)} aria-label="Close the panel"><XIcon /></button>
            </div>
            {panel === 'board' ? (
              <div className="cr-board"><MessageText text={board} /></div>
            ) : (
              <>
                <ol className="cr-chat">
                  {s.messages.map((m, i) => (
                    <li key={i} className={m.role}>
                      <b>{m.role === 'interviewer' ? name : 'You'}{m.screen ? <small> · shared screen</small> : null}</b>
                      {m.hint ? <p className="msg-p hint-note">Asked for a hint</p> : <MessageText text={m.text} />}
                    </li>
                  ))}
                  <li ref={chatEnd} aria-hidden="true" className="cr-chat-end" />
                </ol>
                <form className="cr-compose" onSubmit={(e) => { e.preventDefault(); void send() }}>
                  <input
                    ref={chatBox}
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    placeholder={voiceFirst ? 'Type a name, a number or a correction…' : `Message ${name}…`}
                    aria-label={`Message ${name}`}
                    autoComplete="off"
                    spellCheck
                    maxLength={6000}
                    disabled={blocked || timeUp || phase === 'thinking'}
                  />
                  <button className="btn primary sm" disabled={!typed.trim() || !online || blocked || phase === 'thinking'} aria-label="Send"><SendIcon /></button>
                </form>
              </>
            )}
          </aside>
        )}

        {editorOpen && (
          <section className="cr-work" aria-label="Code">
            <CodeEditor
              code={code}
              setCode={setCode}
              lang={lang}
              setLang={setLang}
              lastRun={lastRun}
              onRan={setLastRun}
              placeholder="Write your code here, and talk it through as you go."
            />
          </section>
        )}
      </div>

      {endOpen && (
        <div className="iv-guard" role="dialog" aria-modal="true" aria-labelledby="end-h">
          <div className="iv-guard-card cr-endcard">
            <PhoneOffIcon />
            <h2 id="end-h">{answered ? 'End the interview?' : 'Leave the interview?'}</h2>
            <p>
              {answered
                ? `End it now and ${name} writes your debrief. Or leave for now and rejoin later from Interviews: the time you’re away isn’t counted.`
                : `You haven’t answered yet. Leave for now and rejoin later, or cancel this interview.`}
            </p>
            <div className="cr-end-actions">
              {answered && <button className="btn primary" onClick={endNow} autoFocus>End and get my debrief</button>}
              <button className="btn" onClick={leave} autoFocus={!answered}>Leave for now</button>
              {!answered && <button className="btn" onClick={() => void cancelIt()} disabled={ending}>{ending ? 'Cancelling…' : 'Cancel this interview'}</button>}
              <button className="link-btn" onClick={() => setEndOpen(false)}>Stay in the interview</button>
            </div>
            <small>While this interview is open you can’t start another one.</small>
          </div>
        </div>
      )}

      {homeOpen && (
        <div className="iv-guard" role="dialog" aria-modal="true" aria-labelledby="home-h">
          <div className="iv-guard-card cr-endcard">
            <HomeIcon />
            <h2 id="home-h">Go to Interviews home?</h2>
            <p>The interview stays open and you can rejoin it from Interviews, but <b>the clock keeps running</b> while you’re away. Leaving the room is recorded in your report.</p>
            <div className="cr-end-actions">
              <button className="btn primary" onClick={() => setHomeOpen(false)} autoFocus>Stay in the interview</button>
              <button className="btn" onClick={leave}>Go to Interviews home</button>
            </div>
          </div>
        </div>
      )}

      {device && !lostFullscreen && <DeviceGuard device={device} why={device === 'camera' ? camError : null} onRetry={() => retry(device)} />}
    </div>
  )
}

/** A button in the call's toolbar: an icon with a short label under it. */
function Tool({ label, aria, children, onClick, on, off, pressed, disabled, title, popup }: {
  label: string
  aria: string
  children: React.ReactNode
  onClick: () => void
  on?: boolean
  off?: boolean
  pressed?: boolean
  disabled?: boolean
  title?: string
  popup?: boolean
}) {
  return (
    <button
      className={`cr-tool ${on ? 'on' : ''} ${off ? 'off' : ''}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={aria}
      title={title ?? aria}
      {...(pressed !== undefined ? { 'aria-pressed': pressed } : {})}
      {...(popup ? { 'aria-haspopup': 'menu' as const, 'aria-expanded': Boolean(pressed) } : {})}
    >
      {children}
      <span aria-hidden="true">{label}</span>
    </button>
  )
}

/**
 * The interviewer's tile: a voice orb that breathes while waiting, pulses with
 * the words while speaking, turns while thinking, and holds a steady ring
 * while listening to you.
 */
function InterviewerTile({ phase, beat, name, role, small }: { phase: Phase; beat: number; name: string; role: string; small?: boolean }) {
  return (
    <div className={`cr-tile them ${small ? '' : 'main'} ${phase === 'speaking' ? 'speaking' : ''}`}>
      <div className={`vr-orb ${phase}`} aria-hidden="true">
        <span className="vr-orb-ring r2" />
        <span className="vr-orb-ring r1" />
        <span key={phase === 'speaking' ? beat % 2 : 'still'} className="vr-orb-core">
          <span className="vr-orb-initial">{name.slice(0, 1)}</span>
        </span>
      </div>
      <span className="cr-chip">{name}{small ? '' : ` · ${role}`}{phase === 'speaking' ? <i className="cr-eq" aria-label="speaking"><i /><i /><i /></i> : null}</span>
    </div>
  )
}
