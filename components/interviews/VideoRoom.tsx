'use client'

/**
 * The face-to-face interview, from the device check to the debrief.
 *
 * Before joining: a checklist like a real call (microphone with a live level,
 * speech to text, speaker test, camera, connection) while the interviewer's
 * opening is prepared in the background, so Join starts it straight away.
 *
 * In the call: the interviewer speaks (streamed: the first sentence plays while
 * the rest is written), you answer out loud; a pause, Done or Space hands the
 * turn back. The stage bar shows where you are in the round. With headphones
 * you can interrupt by speaking. A board shows what the interviewer puts on
 * screen, an editor opens when it's time to code (Python and JavaScript run in
 * the browser), and the transcript is a click away. A failed answer is kept
 * and can be sent again. Your camera never leaves the browser.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'

import CodeEditor, { LANGS } from '@/components/interviews/CodeEditor'
import type { Lang, LastRun } from '@/components/interviews/CodeEditor'
import { fmtClock, MessageText } from '@/components/interviews/parts'
import { streamTurn } from '@/components/interviews/turnClient'
import type { TurnBody } from '@/components/interviews/turnClient'
import { useMic, useMicLevel, useOnline } from '@/components/interviews/useDevices'
import { useVoiceIn, useVoiceOut } from '@/components/interviews/useSpeech'
import { AlertIcon, ArrowRightIcon, CheckIcon, CodeIcon, SendIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { request } from '@/lib/api'
import { INTERVIEWER_NAMES, KINDS, LEVELS, STAGES, STYLES, stageOf } from '@/lib/interviews'
import type { Session, VoiceStats } from '@/lib/interviews'

type Phase = 'speaking' | 'listening' | 'thinking' | 'idle'

/** How long a pause hands the turn back (not while the editor is open). */
const PAUSES = { short: 1800, normal: 2600, long: 3800 } as const
type PauseKey = keyof typeof PAUSES

/** What a real interviewer says while gathering their thoughts. */
const ACKS = ['Okay.', 'Got it.', 'Mm-hm.', 'Right.', 'I see.', 'Okay, thanks.']
/** Say an acknowledgement if the first sentence hasn't arrived by then. */
const ACK_AFTER_MS = 700
/** Words heard while the interviewer talks that count as interrupting (headphones only). */
const BARGE_WORDS = 3

const DEBRIEF_STEPS = ['Reading the whole conversation', 'Scoring each skill', 'Reviewing your answers one by one', 'Picking what to practise next']

const store = {
  get(k: string): string {
    try {
      return window.localStorage.getItem(k) ?? ''
    } catch {
      return ''
    }
  },
  set(k: string, v: string): void {
    try {
      if (v) window.localStorage.setItem(k, v)
      else window.localStorage.removeItem(k)
    } catch {
      /* private mode: drafts are a convenience only */
    }
  },
}
const codeKey = (id: string) => `interview-code:${id}`
const wordCount = (t: string) => t.trim().split(/\s+/).filter(Boolean).length

type CheckState = 'ok' | 'warn' | 'bad' | 'wait'

export default function VideoRoom({ s, setS, onFeedback, feedbackBusy }: {
  s: Session
  setS: Dispatch<SetStateAction<Session | null>>
  /** Write the debrief; resolves true when it was written. */
  onFeedback: () => Promise<boolean>
  feedbackBusy: boolean
}) {
  const navigate = useNavigate()
  const out = useVoiceOut()
  const heard = useVoiceIn()
  const mic = useMic()
  const online = useOnline()
  const [joined, setJoined] = useState(false)
  const [phase, setPhase] = useState<Phase>('idle')
  const [micOn, setMicOn] = useState(true)
  const level = useMicLevel(mic.stream, micOn)
  const [heardYou, setHeardYou] = useState(false)
  const [camOn, setCamOn] = useState(true)
  const [camError, setCamError] = useState<string | null>(null)
  const [pause, setPause] = useState<PauseKey>('normal')
  const [phones, setPhones] = useState(false)
  const [speaker, setSpeaker] = useState<'untested' | 'playing' | 'played'>('untested')
  const [typed, setTyped] = useState('')
  /** The interviewer's words as they stream in (captions). */
  const [live, setLive] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const [code, setCodeState] = useState('')
  const [lang, setLangState] = useState<Lang>('Python')
  const [lastRun, setLastRun] = useState<LastRun | null>(null)
  const [transcriptOpen, setTranscriptOpen] = useState(false)
  /** An answer that didn't reach the interviewer, kept so it can be sent again. */
  const [failed, setFailed] = useState<{ body: TurnBody; error: string; after?: () => void } | null>(null)
  const [opening, setOpening] = useState<{ state: 'idle' | 'preparing' | 'ready' | 'failed'; error?: string }>({ state: 'idle' })
  const [debriefStep, setDebriefStep] = useState(0)
  const sentCode = useRef('')
  const sentRun = useRef<LastRun | null>(null)
  const lastAck = useRef('')
  const listenedAt = useRef(0)
  /** When the interviewer started the current speech, for barge-in. */
  const speakingSince = useRef(0)
  /** The current reply was skipped or interrupted: don't speak the rest of it. */
  const cut = useRef(false)
  /** The turn being streamed, so an answer given after Skip waits for it. */
  const inflight = useRef<Promise<unknown> | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const cam = useRef<MediaStream | null>(null)
  // Live values for callbacks that outlive a render (a turn can take seconds).
  const micOnRef = useRef(micOn)
  const phonesRef = useRef(phones)
  useEffect(() => {
    micOnRef.current = micOn
    phonesRef.current = phones
  }, [micOn, phones])

  // Remembered per browser: pause length, headphones, language.
  useEffect(() => {
    const p = store.get('interview-pause') as PauseKey
    if (p in PAUSES) setPause(p)
    setPhones(store.get('interview-phones') === '1')
    const l = store.get('interview-lang') as Lang
    if ((LANGS as readonly string[]).includes(l)) setLangState(l)
    setCodeState(store.get(codeKey(s.id)))
  }, [s.id])
  const setCode = (v: string) => {
    setCodeState(v)
    store.set(codeKey(s.id), v)
  }
  const setLang = (l: Lang) => {
    setLangState(l)
    store.set('interview-lang', l)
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

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const elapsed = Math.max(0, now - new Date(s.startedAt).getTime())
  const leftMs = s.minutes * 60000 - elapsed
  const over = leftMs < 0
  const soon = !over && leftMs <= 5 * 60000

  // The mic check passes once we've actually heard something.
  useEffect(() => {
    if (level > 0.12) setHeardYou(true)
  }, [level])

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
  }, [camOn, joined])
  useEffect(() => () => cam.current?.getTracks().forEach((t) => t.stop()), [])

  // Closing the tab mid-interview asks first.
  const answered = s.messages.some((m) => m.role === 'candidate')
  useEffect(() => {
    if (!joined || s.done || !answered) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [joined, s.done, answered])

  /** Hand the floor to the candidate: open the mic (if on) and start the answer clock. */
  const listen = useCallback(() => {
    setPhase('listening')
    listenedAt.current = Date.now()
    if (micOnRef.current && heard.supported) heard.start()
    // heard is a stable hook object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heard.supported])

  /** While the interviewer talks: keep the mic open only with headphones (to interrupt), else close it. */
  const micWhileSpeaking = useCallback(() => {
    speakingSince.current = Date.now()
    if (phonesRef.current && micOnRef.current && heard.supported) heard.start()
    else heard.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heard.supported])

  /** The interviewer finished talking: drop a murmur heard over them ("mm-hm"), keep a real start. */
  const afterSpeech = useCallback(() => {
    if (cut.current) return
    if (phonesRef.current && wordCount(heard.peek()) < BARGE_WORDS) heard.take()
    listen()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listen])

  /** Stop the interviewer mid-sentence (Skip, Space, or speaking over them) and listen. */
  const interrupt = useCallback(() => {
    cut.current = true
    out.stop()
    setPhase('listening')
    listenedAt.current = Date.now()
    if (micOnRef.current && heard.supported) heard.start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heard.supported])

  /** Speak a whole line (joining, repeat), then listen. */
  const sayAll = useCallback(
    async (text: string) => {
      cut.current = false
      micWhileSpeaking()
      setPhase('speaking')
      setLive(text)
      await out.speak(text)
      afterSpeech()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [micWhileSpeaking, afterSpeech],
  )

  /**
   * Run one streamed turn: speak sentences as they arrive, keep captions in
   * step, then listen. `ack` plays a short acknowledgement if the reply is slow.
   */
  const runTurn = useCallback(
    async (body: TurnBody, ack: boolean) => {
      heard.stop()
      out.stop()
      cut.current = false
      setFailed(null)
      setPhase('thinking')
      setLive('')
      let got = false
      const ackTimer = ack
        ? setTimeout(() => {
          if (got || cut.current) return
          const pick = ACKS.filter((a) => a !== lastAck.current)[Math.floor(Math.random() * (ACKS.length - 1))]
          lastAck.current = pick
          out.enqueue(pick)
        }, ACK_AFTER_MS)
        : null
      const turn = streamTurn(s.id, body, (sentence) => {
        if (!got) micWhileSpeaking()
        got = true
        if (cut.current) return
        setPhase('speaking')
        setLive((t) => (t ? `${t} ${sentence}` : sentence))
        out.enqueue(sentence)
      })
      inflight.current = turn
      try {
        const next = await turn
        setS(next)
        await out.idle()
        if (next.done) {
          heard.stop()
          setPhase('idle')
        } else afterSpeech()
        return true
      } catch (e) {
        out.stop()
        const msg = (e as Error).message
        if ('opening' in body) setOpening({ state: 'failed', error: msg })
        // Keep the answer: it can be sent again.
        setFailed({ body, error: msg })
        heard.stop()
        setPhase('idle')
        return false
      } finally {
        if (ackTimer) clearTimeout(ackTimer)
        if (inflight.current === turn) inflight.current = null
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.id, micWhileSpeaking, afterSpeech],
  )

  /**
   * A new interview: fetch the opening while the candidate is on the join
   * screen, so pressing Join starts it straight away.
   */
  type Opener = { said: string[]; onSay: ((x: string) => void) | null; done: Promise<Session | null> }
  const opener = useRef<Opener | null>(null)
  const prepare = useCallback(() => {
    const o: Opener = { said: [], onSay: null, done: Promise.resolve(null) }
    setOpening({ state: 'preparing' })
    o.done = streamTurn(s.id, { opening: true }, (x) => {
      o.said.push(x)
      o.onSay?.(x)
    })
      .then((next) => {
        setOpening({ state: 'ready' })
        return next
      })
      .catch((e: Error) => {
        setOpening({ state: 'failed', error: e.message })
        if (opener.current === o) opener.current = null
        return null
      })
    opener.current = o
  }, [s.id])
  useEffect(() => {
    if (s.messages.length || s.done || opener.current) return
    prepare()
    // Runs once per new interview.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.id])

  const playOpener = async (o: Opener) => {
    cut.current = false
    setPhase(o.said.length ? 'speaking' : 'thinking')
    let started = false
    const play = (x: string) => {
      if (!started) micWhileSpeaking()
      started = true
      if (cut.current) return
      setPhase('speaking')
      setLive((t) => (t ? `${t} ${x}` : x))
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
      setFailed({ body: { opening: true }, error: 'Please try again.' })
      return
    }
    setS(next)
    await out.idle()
    if (next.done) setPhase('idle')
    else afterSpeech()
  }

  const join = () => {
    setJoined(true)
    // Start (or resume) the clock now. Only the start time is taken from the reply.
    request<Session>(`/api/interviews/${s.id}`, { method: 'PATCH', body: JSON.stringify({ action: 'begin' }) })
      .then((b) => setS((cur) => (cur ? { ...cur, startedAt: b.startedAt } : cur)))
      .catch(() => {})
    if (s.done) return
    const o = opener.current
    if (o && !s.messages.length) void playOpener(o)
    else if (!s.messages.length) void runTurn({ opening: true }, false)
    else void sayAll(last?.text ?? '')
  }

  const retryOpening = () => {
    if (joined) void runTurn({ opening: true }, false)
    else prepare()
  }

  /** Send what was said (and typed, and coded, and what the code printed) as the answer. */
  const send = useCallback(
    async (opts: { hint?: boolean } = {}) => {
      if (phase === 'thinking' || !online) return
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
      if (!opts.hint && !spoken && !codeToSend) {
        listen()
        return
      }
      let voice: VoiceStats | null = h.text ? h.stats : null
      if (voice && h.firstAt && listenedAt.current) voice = { ...voice, wait: Math.max(0, (h.firstAt - listenedAt.current) / 1000) }
      setTyped('')
      const body: TurnBody = { text: opts.hint ? '' : spoken, hint: Boolean(opts.hint), code: opts.hint ? '' : codeToSend, run: opts.hint ? '' : run, voice }
      const after = () => {
        if (codeToSend) sentCode.current = code
        if (fresh) sentRun.current = fresh
      }
      const ok = await runTurn(body, !opts.hint && Boolean(spoken))
      if (ok) after()
      else setFailed((f) => (f ? { ...f, after } : f))
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, online, typed, editorOpen, code, lang, lastRun, runTurn, listen],
  )

  const resend = async () => {
    if (!failed) return
    const { body, after } = failed
    if (await runTurn(body, false)) after?.()
  }
  const discard = () => {
    setFailed(null)
    listen()
  }

  // A pause after speaking sends the answer, except while coding or offline.
  const hasSpeech = Boolean(heard.final || heard.interim)
  useEffect(() => {
    if (phase !== 'listening' || !hasSpeech || editorOpen || !online) return
    const t = setTimeout(() => void send(), PAUSES[pause])
    return () => clearTimeout(t)
  }, [heard.lastHeard, phase, hasSpeech, editorOpen, send, pause, online])

  // With headphones, speaking over the interviewer interrupts them.
  useEffect(() => {
    if (phase !== 'speaking' || !phones || !micOn) return
    if (heard.lastHeard < speakingSince.current + 600) return
    if (wordCount(`${heard.final} ${heard.interim}`) >= BARGE_WORDS) interrupt()
  }, [heard.lastHeard, heard.final, heard.interim, phase, phones, micOn, interrupt])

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
    if (!joined) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.closest('input, textarea, select, [contenteditable="true"]') || (e.key === ' ' && t.closest('button')))) return
      if (e.ctrlKey || e.metaKey || e.altKey || feedbackBusy) return
      if (e.key === ' ' && phase === 'listening') {
        e.preventDefault()
        void send()
      } else if (e.key === ' ' && phase === 'speaking') {
        e.preventDefault()
        interrupt()
      } else if (e.key.toLowerCase() === 'm') toggleMic()
      else if (e.key.toLowerCase() === 'r' && phase !== 'thinking') repeat()
      else if (e.key.toLowerCase() === 't') setTranscriptOpen((x) => !x)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joined, phase, send, toggleMic, interrupt, feedbackBusy])

  // The debrief takes a little while: show what's happening.
  useEffect(() => {
    if (!feedbackBusy) return
    setDebriefStep(0)
    const t = setInterval(() => setDebriefStep((n) => Math.min(DEBRIEF_STEPS.length - 1, n + 1)), 4500)
    return () => clearInterval(t)
  }, [feedbackBusy])

  const stopAll = () => {
    heard.stop()
    out.stop()
    cam.current?.getTracks().forEach((t) => t.stop())
  }

  const end = async () => {
    if (!s.done && !window.confirm('End the interview now and get your feedback?')) return
    heard.stop()
    out.stop()
    if (await onFeedback()) {
      stopAll()
      store.set(codeKey(s.id), '')
    }
  }

  const leave = () => {
    if (joined && !s.done && answered && !window.confirm('Leave the call? The interview is kept: you can rejoin it from Interviews and carry on.')) return
    stopAll()
    navigate('/interviews')
  }

  const speakerTest = async () => {
    setSpeaker('playing')
    await out.speak(`Hi, I'm ${INTERVIEWER_NAMES[s.style ?? 'balanced']}. If you can hear me clearly, you're all set.`)
    setSpeaker('played')
  }

  const listeningNow = phase === 'listening' && heard.listening
  const name = INTERVIEWER_NAMES[s.style ?? 'balanced']
  const stages = STAGES[s.kind]
  const stageIdx = Math.max(0, stages.findIndex((x) => x.id === stageOf(s)))

  // ---------- before joining: a device check, like a real call ----------
  if (!joined) {
    const micCheck: [CheckState, React.ReactNode] =
      mic.state === 'checking' ? ['wait', 'Asking for your microphone…']
        : mic.state === 'ok' ? [heardYou ? 'ok' : 'wait', heardYou ? 'We can hear you.' : 'Say something: the bar should move.']
          : mic.state === 'blocked' ? ['bad', <>Blocked. Allow the microphone from the icon in the address bar, then <button className="link-btn" onClick={() => void mic.request()}>try again</button>. Or type your answers.</>]
            : mic.state === 'missing' ? ['bad', <>No microphone found. Plug one in and <button className="link-btn" onClick={() => void mic.request()}>try again</button>, or type your answers.</>]
              : ['warn', 'This browser can’t use a microphone here. You’ll type your answers.']
    const sttCheck: [CheckState, string] = heard.supported
      ? ['ok', 'Your answers are written down as you speak.']
      : ['warn', 'Not available in this browser, so you’ll type your answers. Chrome, Edge or Safari let you speak them.']
    const spkCheck: [CheckState, React.ReactNode] = !out.supported
      ? ['warn', 'This browser can’t speak, so you’ll read the interviewer’s words as captions.']
      : speaker === 'played' ? ['ok', <>Played. Didn’t hear it? Turn the volume up or pick another output, then <button className="link-btn" onClick={() => void speakerTest()}>play again</button>.</>]
        : ['wait', <button className="btn sm" onClick={() => void speakerTest()} disabled={speaker === 'playing'}>{speaker === 'playing' ? 'Playing…' : 'Play a test sound'}</button>]
    const camCheck: [CheckState, string] = camOn && !camError ? ['ok', 'Only you can see it. Nothing is recorded.'] : ['warn', camError ?? 'Off. That’s fine: the interviewer can’t see you anyway.']
    const ivCheck: [CheckState, React.ReactNode] = s.done
      ? ['ok', 'This interview has wrapped up. Join to get your debrief.']
      : s.messages.length
        ? ['ok', `Ready to pick up where you left off (${fmtClock(Math.max(0, elapsed))} of ${s.minutes}:00 used).`]
        : opening.state === 'failed'
          ? ['bad', <>Couldn’t prepare the first question{opening.error ? `: ${opening.error}` : '.'} <button className="link-btn" onClick={retryOpening}>Try again</button></>]
          : opening.state === 'ready' ? ['ok', `${name} is ready for you.`] : ['wait', `${name} is preparing your first question…`]

    return (
      <div className="vr vr-lobby">
        <div className="vr-pre">
          <div className="vr-pre-left">
            <div className="vr-self pre">
              {camOn && !camError ? <video ref={videoRef} autoPlay muted playsInline /> : <span className="vr-self-off">{camError ?? 'Camera off'}</span>}
              {mic.state === 'ok' && <MicBars level={level} />}
            </div>
            <div className="vr-pre-cam">
              <button className={`vr-btn ${camOn ? '' : 'off'}`} onClick={() => setCamOn(!camOn)} aria-pressed={camOn}>{camOn ? 'Camera on' : 'Camera off'}</button>
              <button className={`vr-btn ${micOn ? '' : 'off'}`} onClick={() => setMicOn(!micOn)} aria-pressed={micOn} disabled={mic.state !== 'ok'}>{micOn ? 'Mic on' : 'Mic off'}</button>
            </div>
          </div>
          <div className="vr-pre-side">
            <h1>{KINDS[s.kind].label}</h1>
            <p className="vr-pre-sub">
              {s.kind === 'hr' ? s.topic : `${s.topic} · ${LEVELS[s.level]}`} · {s.minutes} minutes · {name}, {STYLES[s.style ?? 'balanced'].label.toLowerCase()} interviewer
              {s.jobTitle ? <><br />Practising for {s.jobTitle}</> : null}
              {s.focus ? <><br />Retake, focusing on: {s.focus}</> : null}
            </p>

            <ul className="vr-checks" aria-label="Device check">
              <Check state={micCheck[0]} label="Microphone">{micCheck[1]}</Check>
              <Check state={sttCheck[0]} label="Speech to text">{sttCheck[1]}</Check>
              <Check state={spkCheck[0]} label="Speaker">{spkCheck[1]}</Check>
              <Check state={camCheck[0]} label="Camera">{camCheck[1]}</Check>
              {!online && <Check state="bad" label="Connection">You’re offline. Reconnect to start.</Check>}
              <Check state={ivCheck[0]} label="Interviewer">{ivCheck[1]}</Check>
            </ul>

            <details className="vr-how">
              <summary>How it works</summary>
              <ol className="vr-flow" aria-label="How the round goes">
                {stages.map((x) => <li key={x.id}>{x.label}</li>)}
              </ol>
              <ul className="vr-pre-list">
                <li>{name} speaks; answer out loud, as on a call. Pause, press <b>Done</b> or <kbd>Space</kbd> to hand back.</li>
                <li><kbd>R</kbd> repeats the question, <kbd>M</kbd> mutes, <kbd>T</kbd> shows the transcript. Say “can you repeat that?” or “give me a moment” as you would in a real interview.</li>
                {(s.kind === 'coding' || s.kind === 'technical') && <li>When it’s time to code, an editor opens. Python and JavaScript run right in the page; keep talking while you type.</li>}
              </ul>
            </details>

            <div className="vr-pause" role="radiogroup" aria-label="Pause before your answer is sent">
              <span>Send my answer after a pause of</span>
              {(Object.keys(PAUSES) as PauseKey[]).map((k) => (
                <button
                  key={k}
                  role="radio"
                  aria-checked={pause === k}
                  className={pause === k ? 'on' : ''}
                  onClick={() => {
                    setPause(k)
                    store.set('interview-pause', k)
                  }}
                >
                  {(PAUSES[k] / 1000).toFixed(1)} s
                </button>
              ))}
            </div>
            {heard.supported && mic.state === 'ok' && (
              <label className="vr-phones">
                <input
                  type="checkbox"
                  checked={phones}
                  onChange={(e) => {
                    setPhones(e.target.checked)
                    store.set('interview-phones', e.target.checked ? '1' : '')
                  }}
                />
                <span><b>I’m wearing headphones</b><small>Lets you interrupt the interviewer by speaking. Without headphones the mic would hear the interviewer’s own voice.</small></span>
              </label>
            )}
            {heard.supported && <p className="vr-fine">Your browser turns your speech into text (Chrome uses Google’s speech service for this).</p>}
            <div className="vr-pre-controls">
              <button className="btn primary vr-join" onClick={join} disabled={!online}>
                {s.done ? 'Join and get my debrief' : s.messages.length ? 'Rejoin the interview' : 'Join the interview'}<ArrowRightIcon />
              </button>
              <button className="link-btn" onClick={() => navigate('/interviews')}>Back to interviews</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ---------- in the call ----------
  const showSide = Boolean(board) || editorOpen || transcriptOpen
  /** Speaking works: typing is still there, but secondary. */
  const voiceFirst = heard.supported && micOn && !heard.error && mic.state === 'ok'
  const caption = phase === 'speaking' ? live : phase === 'idle' && !failed ? live || last?.text || '' : ''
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
          <span className={`vr-clock ${over ? 'over' : soon ? 'soon' : ''}`} aria-label={`Time used ${fmtClock(elapsed)} of ${s.minutes} minutes`}>
            {fmtClock(elapsed)}<small> / {s.minutes}:00</small>
          </span>
          <button className="vr-btn sm ghost" onClick={leave}>Leave</button>
        </span>
      </header>
      <p className="vr-stage-now" aria-hidden="true">{stages[stageIdx].label} · {stageIdx + 1} of {stages.length}</p>

      {!online && <div className="vr-banner bad" role="status"><AlertIcon /> You’re offline. Nothing is lost: reconnect and carry on.</div>}
      {over && !s.done && <div className="vr-banner" role="status">Time’s up. {name} will wrap up after your next answer, or press End for your debrief now.</div>}

      <div className="vr-main">
        <section className="vr-stage" aria-label="Video call">
          <Interviewer phase={phase} beat={out.beat} />
          <div className="vr-name">{name} · {s.kind === 'hr' ? 'Recruiter' : 'Interviewer'} · {phaseLabel(phase, listeningNow)}</div>
          <div className={`vr-self ${camOn && !camError ? '' : 'off'}`}>
            {camOn && !camError ? <video ref={videoRef} autoPlay muted playsInline /> : <span className="vr-self-off">You</span>}
            {micOn && mic.state === 'ok' && <MicBars level={level} />}
            {!micOn && <span className="vr-muted">Muted</span>}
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
        ) : caption ? (
          <p className="vr-cap-them">{caption}</p>
        ) : phase === 'thinking' ? (
          <p className="vr-cap-wait">{name} is thinking…</p>
        ) : (
          <p className="vr-cap-you">
            {hasSpeech ? <>{heard.final} <span>{heard.interim}</span></> : heard.supported && micOn ? 'Listening… answer out loud.' : 'Type your answer below.'}
          </p>
        )}
        {heard.error && <p className="vr-cap-err">{heard.error}</p>}
        {phase === 'listening' && (hasSpeech || typed) && (
          <p className="vr-cap-hint">
            {editorOpen ? `Press Done when you want ${name} to look.` : `Sends after a ${(PAUSES[pause] / 1000).toFixed(1)} s pause.`}{' '}
            <button className="link-btn" onClick={startOver}>Start over</button>
          </p>
        )}
        {phase === 'speaking' && phones && <p className="vr-cap-hint">Start talking to interrupt.</p>}
        {phase !== 'thinking' && !s.done && !failed && (
          <form className={`vr-type ${voiceFirst ? 'quiet' : ''}`} onSubmit={(e) => { e.preventDefault(); void send() }}>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={voiceFirst ? 'Or type here (a name, a number, a correction)…' : 'Type your answer…'}
              aria-label="Type your answer"
              maxLength={6000}
            />
            <button className="btn sm" disabled={!typed.trim() || !online} aria-label="Send"><SendIcon /></button>
          </form>
        )}
      </div>

      {s.done ? (
        <div className="vr-wrap">
          <p><b>{name} has wrapped up.</b> Get your debrief: a verdict, scores, answer-by-answer review, how you sounded, and what to practise next.</p>
          <button className="btn primary" onClick={() => void end()} disabled={feedbackBusy}>{feedbackBusy ? 'Writing your debrief…' : 'Get my feedback'}</button>
        </div>
      ) : (
        <nav className="vr-controls" aria-label="Call controls">
          <button className={`vr-btn ${micOn ? '' : 'off'}`} onClick={toggleMic} aria-pressed={!micOn} disabled={!heard.supported}>{micOn ? 'Mute' : 'Unmute'}</button>
          <button className={`vr-btn ${camOn ? '' : 'off'}`} onClick={() => setCamOn(!camOn)} aria-pressed={!camOn}>{camOn ? 'Camera' : 'Camera off'}</button>
          {(s.kind === 'coding' || s.kind === 'technical' || editorOpen) && (
            <button className={`vr-btn ${editorOpen ? 'on' : ''}`} onClick={() => setEditorOpen(!editorOpen)} aria-pressed={editorOpen}><CodeIcon /> Code</button>
          )}
          <button className={`vr-btn ${transcriptOpen ? 'on' : ''}`} onClick={() => setTranscriptOpen(!transcriptOpen)} aria-pressed={transcriptOpen}>Transcript</button>
          <button className="vr-btn" onClick={repeat} disabled={phase === 'thinking' || !last}>Repeat</button>
          {s.kind !== 'hr' && <button className="vr-btn" onClick={() => void send({ hint: true })} disabled={phase === 'thinking' || phase === 'speaking' || !online}>Hint</button>}
          {phase === 'speaking' && <button className="vr-btn" onClick={interrupt}>Skip</button>}
          <button className="btn primary vr-done" onClick={() => void send()} disabled={phase !== 'listening' || !online}>Done<SendIcon /></button>
          <button className="vr-btn end" onClick={() => void end()} disabled={!answered || feedbackBusy} title={answered ? undefined : 'Answer at least one question first, or Leave'}>End</button>
        </nav>
      )}

      {feedbackBusy && (
        <div className="vr-debrief" role="status" aria-live="polite">
          <div className="vr-debrief-card">
            <span className="iv-spin" aria-hidden="true" />
            <h2>Writing your debrief</h2>
            <ol>
              {DEBRIEF_STEPS.map((x, i) => (
                <li key={x} className={i < debriefStep ? 'done' : i === debriefStep ? 'on' : ''}>{i < debriefStep && <CheckIcon />}{x}</li>
              ))}
            </ol>
            <p>Usually under a minute.</p>
          </div>
        </div>
      )}
    </div>
  )
}

function Check({ state, label, children }: { state: CheckState; label: string; children: React.ReactNode }) {
  return (
    <li className={`vr-check ${state}`}>
      <span className="vr-check-icon" aria-hidden="true">
        {state === 'ok' ? <CheckIcon /> : state === 'wait' ? <i className="vr-check-dot" /> : <AlertIcon />}
      </span>
      <span className="vr-check-body">
        <b>{label}<span className="sr-only">: {state === 'ok' ? 'ready' : state === 'wait' ? 'waiting' : state === 'warn' ? 'limited' : 'problem'}</span></b>
        <span>{children}</span>
      </span>
    </li>
  )
}

/** A live microphone level: three bars that follow how loud you are. */
function MicBars({ level }: { level: number }) {
  const h = (k: number) => `${Math.round(3 + Math.min(1, level * k) * 11)}px`
  return (
    <span className="vr-level live" aria-hidden="true">
      <i style={{ height: h(0.8) }} /><i style={{ height: h(1.3) }} /><i style={{ height: h(1) }} />
    </span>
  )
}

function phaseLabel(p: Phase, live: boolean): string {
  if (p === 'speaking') return 'speaking'
  if (p === 'thinking') return 'thinking'
  if (p === 'listening') return live ? 'listening' : 'waiting for you'
  return 'in the call'
}

/** The interviewer: a drawn portrait that blinks, breathes, and talks while the voice plays. */
function Interviewer({ phase, beat }: { phase: Phase; beat: number }) {
  return (
    <div className={`vr-face ${phase}`} aria-hidden="true">
      <svg viewBox="0 0 200 200">
        <circle className="vr-halo" cx="100" cy="98" r="78" />
        {/* blazer, shirt and lapels */}
        <path d="M28 200c4-34 30-52 72-52s68 18 72 52z" fill="#2f3a33" />
        <path d="M86 150 100 176 114 150z" fill="#efe9dd" />
        <path d="M86 150 100 176 93 200H72l7-44z" fill="#26302a" />
        <path d="M114 150 100 176l7 24h21l-7-44z" fill="#26302a" />
        {/* neck, ears, face */}
        <rect x="89" y="118" width="22" height="34" rx="9" fill="#d6ab8a" />
        <ellipse cx="62.5" cy="90" rx="6" ry="9" fill="#e0b896" />
        <ellipse cx="137.5" cy="90" rx="6" ry="9" fill="#e0b896" />
        <ellipse cx="100" cy="86" rx="37" ry="44" fill="#e9c6a5" />
        <path d="M62 86c-3-31 15-50 39-50 23 0 39 15 38 41 0 5-1 9-2 12-3-15-13-24-27-26-11 7-27 11-45 11-1 4-2 8-3 12z" fill="#2a211a" />
        <g fill="none" stroke="#2a211a" strokeWidth="2.6" strokeLinecap="round">
          <path d="M77 76q8-4 16-1" />
          <path d="M107 75q8-3 16 1" />
        </g>
        <g className="vr-eyes" fill="#231b14">
          <ellipse cx="85" cy="88" rx="3.6" ry="4.4" />
          <ellipse cx="115" cy="88" rx="3.6" ry="4.4" />
        </g>
        <path d="M100 92q-3.5 9 0 13" fill="none" stroke="#c4967a" strokeWidth="2" strokeLinecap="round" />
        <rect key={beat % 2} className="vr-mouth" x="91" y="111" width="18" height="5" rx="2.5" />
      </svg>
      {phase === 'thinking' && <span className="vr-dots"><i /><i /><i /></span>}
    </div>
  )
}
