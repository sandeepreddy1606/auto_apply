'use client'

/**
 * Device checks for the call: the microphone (permission and a live level, so
 * you can see it hears you before you join) and the connection.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

export type MicState = 'checking' | 'ok' | 'blocked' | 'missing' | 'unsupported'

/** Ask for the microphone once; keep the stream for the level meter. */
export function useMic() {
  const [state, setState] = useState<MicState>('checking')
  const [stream, setStream] = useState<MediaStream | null>(null)
  const ref = useRef<MediaStream | null>(null)

  const request = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setState('unsupported')
      return
    }
    setState('checking')
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      ref.current?.getTracks().forEach((t) => t.stop())
      ref.current = st
      setStream(st)
      setState('ok')
    } catch (e) {
      const name = (e as DOMException).name
      setState(name === 'NotFoundError' || name === 'OverconstrainedError' ? 'missing' : 'blocked')
    }
  }, [])

  useEffect(() => {
    void request()
    return () => ref.current?.getTracks().forEach((t) => t.stop())
  }, [request])

  return { state, stream, request }
}

/** The microphone's loudness, 0 to 1, about ten times a second. */
export function useMicLevel(stream: MediaStream | null, on = true): number {
  const [level, setLevel] = useState(0)
  useEffect(() => {
    if (!stream || !on || !stream.getAudioTracks().length) {
      setLevel(0)
      return
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    const ctx = new Ctor()
    const src = ctx.createMediaStreamSource(stream)
    const an = ctx.createAnalyser()
    an.fftSize = 512
    src.connect(an)
    const buf = new Uint8Array(an.fftSize)
    // Browsers start audio suspended until the page is clicked.
    const wake = () => void ctx.resume().catch(() => {})
    wake()
    window.addEventListener('pointerdown', wake)
    window.addEventListener('keydown', wake)
    let raf = 0
    let last = 0
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick)
      if (t - last < 100) return
      last = t
      an.getByteTimeDomainData(buf)
      let sum = 0
      for (const v of buf) {
        const x = (v - 128) / 128
        sum += x * x
      }
      setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 5))
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
      src.disconnect()
      void ctx.close().catch(() => {})
    }
  }, [stream, on])
  return level
}

export function useOnline(): boolean {
  const [online, setOnline] = useState(true)
  useEffect(() => {
    setOnline(navigator.onLine)
    const up = () => setOnline(true)
    const down = () => setOnline(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])
  return online
}
