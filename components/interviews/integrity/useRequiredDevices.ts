'use client'

/**
 * The camera and microphone, required for the whole interview (both formats).
 * The camera is shown to the candidate only and never sent anywhere; the
 * microphone feeds speech to text and the level meter. If either stops
 * (unplugged, blocked, taken by another app), `device` names it: the room
 * blocks the interview until it's back, and the gap is an episode in the
 * integrity log.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

import { useMic } from '../useDevices'

import { monitor } from './monitor'

export function useRequiredDevices(videoRef: RefObject<HTMLVideoElement | null>) {
  const mic = useMic()
  const cam = useRef<MediaStream | null>(null)
  const [camError, setCamError] = useState<string | null>(null)
  const [camTry, setCamTry] = useState(0)
  const [micLost, setMicLost] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError('This browser can’t use a camera.')
      return
    }
    navigator.mediaDevices
      .getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false })
      .then((st) => {
        if (cancelled) return st.getTracks().forEach((t) => t.stop())
        cam.current?.getTracks().forEach((t) => t.stop())
        cam.current = st
        setCamError(null)
        monitor.end('camera')
        if (videoRef.current) videoRef.current.srcObject = st
        st.getVideoTracks()[0]?.addEventListener('ended', () => {
          if (cam.current !== st) return
          monitor.begin('camera', 'camera.stopped')
          setCamError('Your camera stopped.')
        })
      })
      .catch(() => {
        monitor.begin('camera', 'camera.stopped')
        setCamError('Your camera is blocked or in use by another app.')
      })
    return () => {
      cancelled = true
    }
  }, [camTry, videoRef])

  // The video element can mount after the stream arrives (a layout change).
  useEffect(() => {
    if (videoRef.current && cam.current && videoRef.current.srcObject !== cam.current) videoRef.current.srcObject = cam.current
  })

  useEffect(() => () => cam.current?.getTracks().forEach((t) => t.stop()), [])

  useEffect(() => {
    const track = mic.stream?.getAudioTracks()[0]
    if (!track) return
    setMicLost(false)
    monitor.end('microphone')
    const ended = () => {
      monitor.begin('microphone', 'audio.mic_stopped')
      setMicLost(true)
    }
    track.addEventListener('ended', ended)
    return () => track.removeEventListener('ended', ended)
  }, [mic.stream])

  // Blocked or missing from the start counts as stopped too.
  const micBad = micLost || (mic.state !== 'ok' && mic.state !== 'checking')
  useEffect(() => {
    if (mic.state === 'blocked' || mic.state === 'missing' || mic.state === 'unsupported') monitor.begin('microphone', 'audio.mic_stopped')
  }, [mic.state])

  const retry = useCallback((which: 'camera' | 'microphone') => {
    if (which === 'camera') setCamTry((n) => n + 1)
    else void mic.request()
  }, [mic])

  /** Stop the camera (leaving the room). */
  const stopCamera = useCallback(() => {
    cam.current?.getTracks().forEach((t) => t.stop())
    cam.current = null
  }, [])

  return {
    mic,
    camError,
    micLost: micBad,
    device: camError ? ('camera' as const) : micBad ? ('microphone' as const) : null,
    retry,
    stopCamera,
  }
}
