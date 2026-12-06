'use client'

/**
 * Step 2 of 3: the readiness check before the interview starts (or resumes),
 * laid out like a pre-call device check (Meet's green room, Zoom's test
 * call, a proctored exam's system check): one list per group, each row with
 * the device, the device actually in use, its status on the right, and the
 * fix in the row when something needs you.
 *
 *   Audio and video   microphone (with a live input meter) · speech to text ·
 *                     speaker (test sound) · camera (on/off)
 *   System            browser · connection · full screen · interviewer ready
 *
 * Required: browser, connection, full screen, interviewer, and for a spoken
 * interview microphone and speech to text (or "type my answers instead",
 * which drops those two). Speaker and camera are optional. Start unlocks when
 * every required check passes. Meanwhile the opening question is prepared,
 * so Start begins at once.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ComponentType, ReactNode, SVGProps } from 'react'

import { MicBars, PAUSES, prefs } from '@/components/interviews/checks'
import type { CheckState, PauseKey } from '@/components/interviews/checks'
import { prepareOpening } from '@/components/interviews/live'
import type { LiveSession, Opener } from '@/components/interviews/live'
import { fmtClock, KIND_ICON } from '@/components/interviews/parts'
import { useMic, useMicLevel, useOnline } from '@/components/interviews/useDevices'
import { useVision } from '@/components/interviews/integrity/useVision'
import { useVoiceIn, useVoiceOut } from '@/components/interviews/useSpeech'
import {
  AlertIcon, ArrowRightIcon, CameraIcon, CaptionsIcon, CheckIcon, ChevronLeft, ExpandIcon, FaceIcon, GlobeIcon, MicIcon, MonitorIcon, SpeakerIcon, UserIcon, WifiIcon, XIcon,
} from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { INTERVIEWER_NAMES, KINDS, LEVELS, STAGES, STYLES } from '@/lib/interviews'

type Net = { state: 'checking' | 'ok' | 'slow' | 'bad'; ms: number }

/** Full screen, and whether this browser can do it. */
export function useFullscreen() {
  const [on, setOn] = useState(false)
  const [supported, setSupported] = useState(true)
  useEffect(() => {
    setSupported(Boolean(document.fullscreenEnabled))
    const sync = () => setOn(Boolean(document.fullscreenElement))
    sync()
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  const enter = useCallback(async () => {
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
      // Chrome and Edge: Esc stays inside the interview (holding it still leaves full screen).
      const kb = (navigator as Navigator & { keyboard?: { lock?: (keys: string[]) => Promise<void> } }).keyboard
      void kb?.lock?.(['Escape']).catch(() => {})
      return true
    } catch {
      return false
    }
  }, [])
  return { on, supported, enter }
}

/** A device's name as the browser reports it, without the "(1234:abcd)" id tail. */
const deviceName = (label: string | undefined) => (label ?? '').replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*$/i, '').trim()

export default function Readiness({ s, rejoin, onStart, starting, startError }: {
  s: LiveSession
  /** The interview is already under way (coming back to it). */
  rejoin: boolean
  /** Start (or rejoin); `typed` means answers will be typed, not spoken. */
  onStart: (typed: boolean) => void
  starting: boolean
  startError: string | null
}) {
  const navigate = useNavigate()
  const voice = s.mode === 'video'
  const out = useVoiceOut()
  const heard = useVoiceIn()
  const mic = useMic()
  const level = useMicLevel(mic.stream)
  const online = useOnline()
  const fs = useFullscreen()
  const [heardYou, setHeardYou] = useState(false)
  const [typed, setTyped] = useState(false)
  const [speaker, setSpeaker] = useState<'untested' | 'playing' | 'played'>('untested')
  const camOn = true
  const [camTry, setCamTry] = useState(0)
  const [consent, setConsent] = useState(false)
  const [screens, setScreens] = useState<'one' | 'many' | 'unknown'>('unknown')
  const [camError, setCamError] = useState<string | null>(null)
  const [camLabel, setCamLabel] = useState('')
  const [pause, setPause] = useState<PauseKey>('normal')
  const [net, setNet] = useState<Net>({ state: 'checking', ms: 0 })
  const [fsError, setFsError] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)
  const cam = useRef<MediaStream | null>(null)
  const vision = useVision(videoRef, { on: camOn && !camError && Boolean(camLabel), report: false })
  const name = INTERVIEWER_NAMES[s.style ?? 'balanced']
  const Icon = KIND_ICON[s.kind]
  const micLabel = deviceName(mic.stream?.getAudioTracks()[0]?.label)

  useEffect(() => {
    const p = prefs.get('interview-pause') as PauseKey
    if (p in PAUSES) setPause(p)
  }, [])
  useEffect(() => {
    if (level > 0.12) setHeardYou(true)
  }, [level])

  // The opening question, prepared now so Start begins at once.
  const [opener, setOpener] = useState<Opener | null>(null)
  const [, bump] = useState(0)
  useEffect(() => {
    if (rejoin || s.messages.length) return
    const o = prepareOpening(s.id)
    const f = () => bump((n) => n + 1)
    o.listeners.add(f)
    setOpener(o)
    return () => {
      o.listeners.delete(f)
    }
  }, [s.id, rejoin, s.messages.length])
  const retryOpening = () => {
    const o = prepareOpening(s.id)
    o.listeners.add(() => bump((n) => n + 1))
    setOpener(o)
  }

  // Connection: online, and the server answers in reasonable time.
  const pingServer = useCallback(async () => {
    setNet({ state: 'checking', ms: 0 })
    const t0 = performance.now()
    try {
      const r = await fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(8000) })
      const ms = Math.round(performance.now() - t0)
      setNet({ state: r.ok ? (ms > 1500 ? 'slow' : 'ok') : 'bad', ms })
    } catch {
      setNet({ state: 'bad', ms: 0 })
    }
  }, [])
  useEffect(() => {
    void pingServer()
  }, [pingServer, online])

  // Camera preview: shown to you only, never recorded or sent.
  useEffect(() => {
    let cancelled = false
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError('This browser can’t show your camera.')
      return
    }
    navigator.mediaDevices
      .getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false })
      .then((st) => {
        if (cancelled) return st.getTracks().forEach((t) => t.stop())
        cam.current = st
        setCamError(null)
        setCamLabel(deviceName(st.getVideoTracks()[0]?.label))
        if (videoRef.current) videoRef.current.srcObject = st
      })
      .catch(() => setCamError('Camera is blocked or in use by another app.'))
    return () => {
      cancelled = true
    }
  }, [camTry])

  // Screens: Chrome and Edge can tell whether more than one is connected; elsewhere it's not accessible.
  useEffect(() => {
    const scr = window.screen as Screen & EventTarget & { isExtended?: boolean }
    if (typeof scr.isExtended !== 'boolean') return
    const sync = () => setScreens(scr.isExtended ? 'many' : 'one')
    sync()
    scr.addEventListener('change', sync)
    return () => scr.removeEventListener('change', sync)
  }, [])
  useEffect(() => () => cam.current?.getTracks().forEach((t) => t.stop()), [])

  const speakerTest = async () => {
    setSpeaker('playing')
    await out.speak(`Hi, I'm ${name}. If you can hear me clearly, you're all set.`)
    setSpeaker('played')
  }

  const enterFs = async () => {
    setFsError('')
    if (!(await fs.enter())) setFsError('The browser refused. Click again, or press F11.')
  }

  // ---------- the states ----------
  const browserOk = typeof window !== 'undefined' && 'ReadableStream' in window && 'fetch' in window && (!voice || 'AudioContext' in window || 'webkitAudioContext' in window)
  const netState: CheckState = !online ? 'bad' : net.state === 'checking' ? 'wait' : net.state === 'bad' ? 'bad' : 'ok'
  const ivState: CheckState = rejoin || s.messages.length ? 'ok' : opener?.state === 'failed' ? 'bad' : opener?.state === 'ready' ? 'ok' : 'wait'
  const fsState: CheckState = !fs.supported ? 'bad' : fs.on ? 'ok' : 'warn'
  const micState: CheckState = mic.state === 'checking' ? 'wait' : mic.state === 'ok' ? 'ok' : 'bad'
  const sttState: CheckState = heard.supported ? 'ok' : 'bad'
  const spkState: CheckState = !out.supported ? 'warn' : speaker === 'played' ? 'ok' : 'wait'
  const camState: CheckState = camError ? 'bad' : cam.current || camLabel ? 'ok' : 'wait'
  const scrState: CheckState = screens === 'many' ? 'bad' : 'ok'
  // The face check can't run in every browser; then it isn't required here (and is noted in the report).
  const faceState: CheckState = vision.status === 'unavailable' ? 'warn'
    : camState !== 'ok' || vision.status === 'loading' || vision.faces === null ? 'wait'
      : !vision.dark && vision.faces === 'one' ? 'ok' : 'warn'
  const consentState: CheckState = consent ? 'ok' : 'warn'

  const speaking = voice && !typed
  const required: CheckState[] = [
    browserOk ? 'ok' : 'bad', netState, ivState, fsState, micState, camState, scrState, consentState,
    ...(vision.status === 'unavailable' ? [] : [faceState]), ...(speaking ? [sttState] : []),
  ]
  const passed = required.filter((x) => x === 'ok').length
  const ready = passed === required.length && online
  const voiceTrouble = voice && (micState === 'bad' || sttState === 'bad')
  const usedMs = Math.max(0, Date.parse(s.serverNow) - Date.parse(s.startedAt))

  return (
    <div className="ivs wide">
      <header className="ivs-head">
        <button className="ivs-back" onClick={() => navigate('/interviews')} aria-label="Back to interviews"><ChevronLeft /></button>
        <h1>{rejoin ? 'Rejoin your interview' : 'Check your setup'}</h1>
        <ol className="iv-steps ivs-steps" aria-label="Steps">
          <li className="done">Configure</li>
          <li className="on" aria-current="step">Check</li>
          <li>Interview</li>
        </ol>
      </header>

      <div className="ivs-body">
        <div className="ivs-card ivc">
          <div className="ivc-progress" role="status" aria-live="polite">
            <span className="ivs-label">{ready ? 'You’re ready to start' : 'Before you start'}</span>
            <span className={`ivc-count ${ready ? 'ok' : ''}`}>{passed} of {required.length} required checks passed</span>
            <span className="ivc-track" aria-hidden="true"><i style={{ width: `${(passed / required.length) * 100}%` }} /></span>
          </div>

          {(
            <section className="ivc-group" aria-labelledby="g-av">
              <h2 id="g-av" className="ivc-group-h">Audio and video</h2>
              <ul className="ivc-list">
                {(
                  <Row icon={MicIcon} label="Microphone" state={micState}
                    word={micState === 'wait' ? 'Waiting for permission' : micState === 'bad' ? (mic.state === 'blocked' ? 'Blocked' : 'Not found') : undefined}
                    detail={
                      mic.state === 'ok' ? <>{micLabel ? <>Using <b>{micLabel}</b>. </> : null}{heardYou ? 'We can hear you.' : 'Say something to see the meter move.'}</>
                        : mic.state === 'checking' ? 'Allow the microphone when your browser asks.'
                          : mic.state === 'blocked' ? <>Allow it from the camera icon in the address bar, then <button className="link-btn" onClick={() => void mic.request()}>check again</button>.</>
                            : mic.state === 'missing' ? <>Plug in a microphone, then <button className="link-btn" onClick={() => void mic.request()}>check again</button>.</>
                              : 'This browser can’t use a microphone here.'
                    }
                    extra={mic.state === 'ok' ? <Meter level={level} /> : null}
                  />
                )}
                {speaking && (
                  <Row icon={CaptionsIcon} label="Speech to text" state={sttState} word={sttState === 'bad' ? 'Not supported' : undefined}
                    detail={heard.supported ? <>Written down as you speak, and sent after a pause (or press <kbd>Space</kbd>).</> : 'This browser can’t turn speech into text. Use Chrome, Edge or Safari, or type your answers.'}
                    action={heard.supported ? (
                      <div className="ivs-seg ivc-seg" role="radiogroup" aria-label="Send my answer after a pause of">
                        {(Object.keys(PAUSES) as PauseKey[]).map((k) => (
                          <button key={k} role="radio" aria-checked={pause === k} className={pause === k ? 'on' : ''} onClick={() => { setPause(k); prefs.set('interview-pause', k) }}>
                            {(PAUSES[k] / 1000).toFixed(1)} s
                          </button>
                        ))}
                      </div>
                    ) : undefined} />
                )}
                {voice && <Row icon={SpeakerIcon} label="Speaker" optional state={spkState}
                  detail={!out.supported ? 'This browser can’t speak: you’ll read the interviewer as captions.' : speaker === 'played' ? <>Played. Didn’t hear it? Turn the volume up, then <button className="link-btn" onClick={() => void speakerTest()}>play again</button>.</> : `Hear how ${name} sounds before you start.`}
                  action={out.supported && speaker !== 'played'
                    ? <button className="btn sm" onClick={() => void speakerTest()} disabled={speaker === 'playing'}>{speaker === 'playing' ? 'Playing…' : 'Test speaker'}</button>
                    : undefined}
                />}
                <Row icon={CameraIcon} label="Camera" state={camState} word={camState === 'bad' ? 'Blocked' : camState === 'wait' ? 'Waiting for permission' : undefined}
                  detail={!camError
                    ? <>{camLabel ? <>Using <b>{camLabel}</b>. </> : 'Allow the camera when your browser asks. '}It stays on for the whole interview; only you see it, and nothing is recorded.</>
                    : <>{camError} Allow it from the camera icon in the address bar, then <button className="link-btn" onClick={() => setCamTry((n) => n + 1)}>check again</button>.</>}
                />
                <Row icon={FaceIcon} label="Your face" state={faceState}
                  word={vision.status === 'unavailable' ? 'Not accessible' : faceState === 'wait' ? 'Looking' : faceState === 'ok' ? 'In view' : vision.dark ? 'Too dark' : vision.faces === 'many' ? 'More than one' : 'Not found'}
                  detail={vision.status === 'unavailable' ? 'The face check can’t run in this browser. You can still start; it’s noted in your report.'
                    : vision.dark ? 'It’s too dark to see you. Turn on a light in front of you.'
                      : vision.faces === 'many' ? 'More than one face is in view. Only you should be in the picture.'
                        : vision.faces === 'none' ? 'We can’t see your face. Sit facing the camera, with your face in the frame.'
                          : faceState === 'ok' ? 'One face, in view. Stay in the frame during the interview.' : 'Checking that we can see you…'} />
              </ul>
              {(voiceTrouble || typed) && (
                <label className="ivc-typed">
                  <input type="checkbox" checked={typed} onChange={(e) => setTyped(e.target.checked)} />
                  <span><b>Type my answers instead.</b> The interviewer still speaks and speech to text isn’t needed. Your microphone and camera stay on.</span>
                </label>
              )}
            </section>
          )}

          <section className="ivc-group" aria-labelledby="g-sys">
            <h2 id="g-sys" className="ivc-group-h">System</h2>
            <ul className="ivc-list">
              <Row icon={GlobeIcon} label="Browser" state={browserOk ? 'ok' : 'bad'} word={browserOk ? undefined : 'Not supported'}
                detail={browserOk ? 'Supports everything the interview needs.' : 'Missing features the interview needs. Use a current Chrome, Edge, Firefox or Safari.'} />
              <Row icon={WifiIcon} label="Connection" state={netState}
                word={!online ? 'Offline' : net.state === 'bad' ? 'No connection' : net.state === 'slow' ? 'Slow' : undefined}
                detail={!online ? 'You’re offline. Reconnect to start.'
                  : net.state === 'checking' ? 'Measuring the connection to the server…'
                    : net.state === 'bad' ? <>Can’t reach the server. <button className="link-btn" onClick={() => void pingServer()}>Check again</button></>
                      : <>{net.ms} ms to the server{net.state === 'slow' ? ': replies may lag.' : '.'} <button className="link-btn" onClick={() => void pingServer()}>Check again</button></>}
              />
              <Row icon={ExpandIcon} label="Full screen" state={fsState} word={fsState === 'bad' ? 'Not available' : undefined}
                detail={!fs.supported ? 'This browser can’t go full screen. Use Chrome, Edge or Firefox on a computer.'
                  : fs.on ? 'Stay in full screen: leaving it stops the interview (the clock keeps running) and is recorded.'
                    : fsError || 'The interview runs in full screen, like a proctored round.'}
                action={fsState === 'warn' ? <button className="btn primary sm" onClick={() => void enterFs()}>Enter full screen</button> : undefined}
              />
              <Row icon={MonitorIcon} label="Screens" state={scrState}
                word={screens === 'many' ? 'More than one' : screens === 'unknown' ? 'Not accessible' : 'One screen'}
                detail={screens === 'many' ? 'Another screen is connected. Disconnect it, or set your displays to show only this one.'
                  : screens === 'one' ? 'Only this screen is connected. Connecting another during the interview stops it.'
                    : 'This browser can’t tell how many screens are connected (Chrome and Edge can). Use only one.'}
              />
              <Row icon={UserIcon} label="Interviewer" state={ivState} word={ivState === 'wait' ? 'Preparing' : ivState === 'bad' ? 'Not ready' : undefined}
                detail={rejoin || s.messages.length ? `${name} is waiting to pick up where you left off.`
                  : ivState === 'bad' ? <>Couldn’t prepare the first question{opener?.error ? `: ${opener.error}` : '.'} <button className="link-btn" onClick={retryOpening}>Try again</button></>
                    : ivState === 'ok' ? `${name} is ready, with your first question.` : `${name} is preparing your first question…`}
              />
            </ul>
          </section>

        </div>

        <aside className="ivs-preview ivr-preview" aria-label="Your interview">
          <div className="ivr-cam">
            {camOn && !camError ? <video ref={videoRef} autoPlay muted playsInline /> : <span className="ivr-cam-off">{camError ?? 'Camera off'}</span>}
            {mic.state === 'ok' && <MicBars level={level} />}
          </div>
          {!voice && <p className="ivs-pv-blurb">A typed interview: {name} writes, you type your answers. Code goes in the code tool or in fenced blocks.</p>}

          <div className="ivs-pv-top">
            <span className={`ivs-pv-icon ${s.kind}`} aria-hidden="true"><Icon /></span>
            <div>
              <h2>{KINDS[s.kind].label}</h2>
              <p className="ivs-pv-meta">
                {s.minutes} min · {voice ? 'face to face' : 'typed'}{s.kind !== 'hr' ? ` · ${LEVELS[s.level].toLowerCase()}` : ''}
              </p>
            </div>
          </div>
          <div className="ivs-pv-block">
            <p className="ivs-pv-who"><b>{name}</b>, {STYLES[s.style ?? 'balanced'].label.toLowerCase()} · {s.topic}</p>
            <p className="ivs-pv-who">{s.resumeLabel ? `Reading ${s.resumeLabel}` : 'No resume'}{s.jobTitle ? <>, for <b>{s.jobTitle}</b></> : null}</p>
            {s.focus && <p className="ivs-pv-who">Retake, focusing on: {s.focus}</p>}
            {rejoin && <p className="ivs-pv-who">{fmtClock(usedMs)} of {s.minutes}:00 used. The clock kept running while you were away.</p>}
          </div>
          <details className="ivs-pv-block ivr-how">
            <summary>How it goes</summary>
            <ol className="ivs-pv-stages">{STAGES[s.kind].map((x) => <li key={x.id}>{x.label}</li>)}</ol>
          </details>

          <section className="ivs-pv-block ivr-mon ivc-consent" aria-labelledby="g-mon">
            <h3 id="g-mon">Monitored during the interview</h3>
            <ul className="ivc-mon">
              <li><b>Checked:</b> leaving the window or full screen, paste, copy and blocked shortcuts, extra screens, your camera and microphone staying on, time away.</li>
              <li><b>Never captured:</b> your typing outside answers, your clipboard, or any audio or video.</li>
              <li><b>Kept:</b> timed events in this interview’s report. Interviews can’t be deleted.</li>
            </ul>
            <label className="ivr-agree">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>I understand and agree to these checks.</span>
            </label>
          </section>

          <div className="ivs-pv-go">
            {startError
              ? <p className="ivs-msg bad on-ink" role="alert">{startError}</p>
              : !ready && <p className="ivr-left" id="start-why">{required.length - passed} required check{required.length - passed === 1 ? '' : 's'} still to pass.</p>}
            <button className="btn hero-btn ivs-next" onClick={() => onStart(typed || !voice)} disabled={!ready || starting} aria-describedby={ready ? undefined : 'start-why'}>
              {starting ? <><span className="iv-spin" aria-hidden="true" />Starting…</> : <>{rejoin ? 'Rejoin the interview' : 'Start the interview'}<ArrowRightIcon /></>}
            </button>
            <p className="ivs-pv-fine">{ready ? 'The clock starts when you press Start.' : 'Start unlocks when every required check passes.'}</p>
          </div>
        </aside>
      </div>
    </div>
  )
}

const WORD: Record<CheckState, string> = { ok: 'Ready', wait: 'Checking', warn: 'Needs you', bad: 'Failed' }
const STATUS_ICON: Record<CheckState, ComponentType<SVGProps<SVGSVGElement>> | null> = { ok: CheckIcon, wait: null, warn: AlertIcon, bad: XIcon }

/**
 * One check: the device's icon, its name (and "Optional"), what's in use or
 * what to do, then on the right either its status or the one action it needs.
 */
function Row({ icon: I, label, optional, state, word, detail, extra, action }: {
  icon: ComponentType<SVGProps<SVGSVGElement>>
  label: string
  optional?: boolean
  state: CheckState
  word?: string
  detail: ReactNode
  extra?: ReactNode
  action?: ReactNode
}) {
  const S = STATUS_ICON[state]
  return (
    <li className={`ivc-row ${state}`}>
      <span className="ivc-dev" aria-hidden="true"><I /></span>
      <div className="ivc-main">
        <div className="ivc-name">
          <b>{label}</b>
          {optional && <small>Optional</small>}
        </div>
        <div className="ivc-detail">{detail}</div>
        {extra}
      </div>
      <div className="ivc-side">
        {action ?? (
          <span className={`ivc-status ${state}`}>
            {S ? <S aria-hidden="true" /> : <i className="ivc-spin" aria-hidden="true" />}
            {word ?? WORD[state]}
          </span>
        )}
      </div>
    </li>
  )
}

/** The microphone's input level, as a row of segments (like a call app's input meter). */
function Meter({ level }: { level: number }) {
  const lit = Math.round(Math.min(1, level * 1.4) * 14)
  return (
    <span className="ivc-meter" role="meter" aria-label="Microphone input level" aria-valuemin={0} aria-valuemax={14} aria-valuenow={lit}>
      {Array.from({ length: 14 }, (_, i) => <i key={i} className={i < lit ? (i >= 11 ? 'hot' : 'on') : ''} />)}
    </span>
  )
}
