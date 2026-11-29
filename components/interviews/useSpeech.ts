'use client'

/**
 * The browser's own speech: the interviewer's voice (speechSynthesis) and
 * the candidate's answers as text (SpeechRecognition). Both are free and
 * built in. Recognition works in Chrome, Edge and Safari (Chrome sends the
 * audio to its speech service to transcribe it); elsewhere the candidate types.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import { countFillers } from '@/lib/interviews'
import type { VoiceStats } from '@/lib/interviews'

// ---------- voice out ----------

/** Voices that sound natural, best first; then any English voice. */
const PREFERRED = [/natural/i, /google uk english female/i, /google us english/i, /samantha/i, /aria/i, /jenny/i, /karen/i, /daniel/i]

function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const english = voices.filter((v) => /^en[-_]/i.test(v.lang))
  for (const re of PREFERRED) {
    const v = english.find((x) => re.test(x.name))
    if (v) return v
  }
  return english.find((v) => /en[-_](IN|US|GB)/i.test(v.lang)) ?? english[0] ?? null
}

/** Sentences, so long turns aren't cut off (Chrome stops a single utterance after ~15 s). */
export function sentences(text: string): string[] {
  return (text.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) ?? [text]).map((s) => s.trim()).filter(Boolean)
}

export function useVoiceOut() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [speaking, setSpeaking] = useState(false)
  const [beat, setBeat] = useState(0)
  const voice = useRef<SpeechSynthesisVoice | null>(null)
  const run = useRef(0)

  useEffect(() => {
    if (!supported) return
    const load = () => {
      voice.current = pickVoice(window.speechSynthesis.getVoices())
    }
    load()
    window.speechSynthesis.addEventListener('voiceschanged', load)
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', load)
      window.speechSynthesis.cancel()
    }
  }, [supported])

  // Sentences waiting to be spoken, and who's waiting for the queue to empty.
  const queue = useRef<string[]>([])
  const draining = useRef(false)
  const idleWaiters = useRef<(() => void)[]>([])

  const settle = () => {
    const w = idleWaiters.current
    idleWaiters.current = []
    w.forEach((f) => f())
  }

  const stop = useCallback(() => {
    run.current++
    queue.current = []
    if (supported) window.speechSynthesis.cancel()
    setSpeaking(false)
    draining.current = false
    settle()
  }, [supported])

  /** Speak one utterance; resolves when it ends (or a guard timer fires). */
  const utter = useCallback(
    (s: string, mine: number) =>
      new Promise<void>((resolve) => {
        if (run.current !== mine) return resolve()
        const words = s.split(/\s+/).length
        const guard = setTimeout(resolve, Math.max(3000, words * 520 + 1500))
        const done = () => {
          clearTimeout(guard)
          resolve()
        }
        const u = new SpeechSynthesisUtterance(s)
        if (voice.current) u.voice = voice.current
        u.onboundary = () => setBeat((b) => b + 1)
        u.onend = done
        u.onerror = done
        window.speechSynthesis.speak(u)
      }),
    [],
  )

  /** Add text to what's being said, as soon as it arrives (streamed turns). */
  const enqueue = useCallback(
    (text: string) => {
      if (!supported || !text.trim()) return
      queue.current.push(...sentences(text))
      if (draining.current) return
      draining.current = true
      const mine = run.current
      setSpeaking(true)
      void (async () => {
        while (queue.current.length && run.current === mine) await utter(queue.current.shift()!, mine)
        if (run.current === mine) {
          draining.current = false
          setSpeaking(false)
          settle()
        }
      })()
    },
    [supported, utter],
  )

  /** Resolves once everything queued has been spoken. */
  const idle = useCallback(
    () => (draining.current ? new Promise<void>((r) => idleWaiters.current.push(r)) : Promise.resolve()),
    [],
  )

  /** Speak; resolves when finished or stopped. */
  const speak = useCallback(
    async (text: string) => {
      if (!supported || !text.trim()) return
      window.speechSynthesis.cancel()
      const mine = ++run.current
      queue.current = []
      draining.current = false
      setSpeaking(true)
      for (const s of sentences(text)) {
        if (run.current !== mine) break
        await new Promise<void>((resolve) => {
          // Some browsers (no voices installed) never fire "end": don't wait forever.
          const words = s.split(/\s+/).length
          const guard = setTimeout(resolve, Math.max(3000, words * 520 + 1500))
          const done = () => {
            clearTimeout(guard)
            resolve()
          }
          const u = new SpeechSynthesisUtterance(s)
          if (voice.current) u.voice = voice.current
          u.rate = 1
          u.pitch = 1
          u.onboundary = () => setBeat((b) => b + 1)
          u.onend = done
          u.onerror = done
          window.speechSynthesis.speak(u)
        })
      }
      if (run.current === mine) setSpeaking(false)
    },
    [supported],
  )

  return { supported, speaking, beat, speak, enqueue, idle, stop }
}

// ---------- voice in ----------

interface RecognitionResult { isFinal: boolean; 0: { transcript: string } }
interface RecognitionEvent { resultIndex: number; results: ArrayLike<RecognitionResult> }
interface Recognition {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((e: RecognitionEvent) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecognitionCtor = new () => Recognition

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export interface Heard {
  text: string
  stats: VoiceStats | null
  /** When the first word was heard (ms since epoch), or 0. */
  firstAt: number
}

export function useVoiceIn() {
  const [supported] = useState(() => recognitionCtor() !== null)
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [final, setFinal] = useState('')
  const [error, setError] = useState<string | null>(null)
  /** When speech was last heard (ms), for "send when you pause". */
  const [lastHeard, setLastHeard] = useState(0)
  const rec = useRef<Recognition | null>(null)
  const want = useRef(false)
  const finalRef = useRef('')
  const firstAt = useRef(0)
  const lastAt = useRef(0)

  const start = useCallback(() => {
    const Ctor = recognitionCtor()
    if (!Ctor) return
    want.current = true
    setError(null)
    if (rec.current) return
    const r = new Ctor()
    r.continuous = true
    r.interimResults = true
    r.lang = /^en/i.test(navigator.language) ? navigator.language : 'en-US'
    r.onresult = (e) => {
      let tmp = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) finalRef.current = `${finalRef.current} ${res[0].transcript}`.trim()
        else tmp += res[0].transcript
      }
      const now = Date.now()
      if (!firstAt.current) firstAt.current = now
      lastAt.current = now
      setFinal(finalRef.current)
      setInterim(tmp.trim())
      setLastHeard(now)
    }
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        want.current = false
        setError('The microphone is blocked. Allow it in the browser’s address bar, or type your answer.')
      } else if (e.error === 'audio-capture') {
        want.current = false
        setError('No microphone was found. Plug one in, or type your answer.')
      }
    }
    // Recognition stops by itself after a silence; keep it going while wanted.
    r.onend = () => {
      rec.current = null
      if (want.current) {
        setTimeout(() => {
          if (want.current) start()
        }, 250)
      } else setListening(false)
    }
    rec.current = r
    try {
      r.start()
      setListening(true)
    } catch {
      rec.current = null
    }
  }, [])

  const stop = useCallback(() => {
    want.current = false
    rec.current?.stop()
    setListening(false)
  }, [])

  /** Take everything heard so far (and how it sounded), and start fresh. */
  const take = useCallback((): Heard => {
    const text = `${finalRef.current} ${interimText.current}`.trim()
    const seconds = firstAt.current ? Math.max(1, (lastAt.current - firstAt.current) / 1000) : 0
    const words = text ? text.split(/\s+/).length : 0
    const heardAt = firstAt.current
    finalRef.current = ''
    interimText.current = ''
    firstAt.current = 0
    lastAt.current = 0
    setFinal('')
    setInterim('')
    return { text, stats: words ? { seconds: Math.round(seconds), words, fillers: countFillers(text) } : null, firstAt: heardAt }
  }, [])

  /** What's been heard so far, without taking it. */
  const peek = useCallback((): string => `${finalRef.current} ${interimText.current}`.trim(), [])

  // The latest interim text, readable from take() without re-creating it.
  const interimText = useRef('')
  useEffect(() => {
    interimText.current = interim
  }, [interim])

  useEffect(() => () => {
    want.current = false
    rec.current?.abort()
  }, [])

  return { supported, listening, interim, final, error, lastHeard, start, stop, take, peek }
}
