'use client'

/**
 * Sharing your screen in the interview, as in a real video call: the browser
 * asks which window, tab or screen; it shows in the call; and with each answer
 * a snapshot of it goes to the interviewer (only when it changed since the
 * last one). Stopping from the browser's own "Stop sharing" bar works too.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import type { ScreenShot } from '@/lib/interviews'

/** Snapshots are scaled down to this width: readable code, a modest upload. */
const MAX_WIDTH = 1280

export interface Snapshot { shot: ScreenShot; sig: string }

export function useScreenShare() {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const video = useRef<HTMLVideoElement | null>(null)
  const current = useRef<MediaStream | null>(null)
  const lastSig = useRef('')

  const supported = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getDisplayMedia)

  const stop = useCallback(() => {
    current.current?.getTracks().forEach((t) => t.stop())
    current.current = null
    setStream(null)
  }, [])

  const start = useCallback(async () => {
    setError(null)
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setError('This browser can’t share your screen.')
      return
    }
    try {
      const st = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 5 },
        audio: false,
        // Chrome: don't offer this tab (sharing the call shows the call).
        selfBrowserSurface: 'exclude',
        surfaceSwitching: 'include',
      } as DisplayMediaStreamOptions)
      st.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (current.current === st) stop()
      })
      current.current?.getTracks().forEach((t) => t.stop())
      current.current = st
      lastSig.current = ''
      setStream(st)
    } catch (e) {
      // Cancelled in the picker: nothing to say.
      if ((e as DOMException)?.name !== 'NotAllowedError' && (e as DOMException)?.name !== 'AbortError') setError('Couldn’t share your screen. Try again.')
    }
  }, [stop])

  // Stop sharing when the room closes.
  useEffect(() => () => current.current?.getTracks().forEach((t) => t.stop()), [])

  /** Where the shared screen shows (a callback ref, so it survives layout changes). */
  const attach = useCallback((el: HTMLVideoElement | null) => {
    video.current = el
    if (el && el.srcObject !== current.current) el.srcObject = current.current
  }, [])
  useEffect(() => {
    if (video.current && video.current.srcObject !== stream) video.current.srcObject = stream
  }, [stream])

  /** A snapshot of the shared screen, or null if not sharing or it hasn't changed since the last one sent. */
  const snapshot = useCallback((): Snapshot | null => {
    const v = video.current
    if (!current.current || !v || !v.videoWidth) return null
    const sig = signature(v)
    if (sig === lastSig.current) return null
    const scale = Math.min(1, MAX_WIDTH / v.videoWidth)
    const c = document.createElement('canvas')
    c.width = Math.round(v.videoWidth * scale)
    c.height = Math.round(v.videoHeight * scale)
    const ctx = c.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(v, 0, 0, c.width, c.height)
    const data = c.toDataURL('image/jpeg', 0.72).split(',')[1] ?? ''
    return data ? { shot: { type: 'image/jpeg', data }, sig } : null
  }, [])

  /** The snapshot reached the interviewer: don't send the same picture again. */
  const sent = useCallback((sig: string) => {
    lastSig.current = sig
  }, [])

  return { stream, error, supported, start, stop, attach, snapshot, sent, clearError: () => setError(null) }
}

/** A coarse fingerprint of the frame (32×18, 16 grey levels), to tell whether it changed. */
function signature(v: HTMLVideoElement): string {
  const c = document.createElement('canvas')
  c.width = 32
  c.height = 18
  const ctx = c.getContext('2d', { willReadFrequently: true })
  if (!ctx) return String(Date.now())
  ctx.drawImage(v, 0, 0, 32, 18)
  const px = ctx.getImageData(0, 0, 32, 18).data
  let sig = ''
  for (let i = 0; i < px.length; i += 4) sig += String.fromCharCode(65 + (((px[i] + px[i + 1] + px[i + 2]) / 3) >> 4))
  return sig
}
