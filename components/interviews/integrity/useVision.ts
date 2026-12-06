'use client'

/**
 * Face checks on the camera, in the browser: MediaPipe's Face Landmarker
 * (served from /public/mediapipe) looks at about three frames a second, and
 * lib/interviews/vision-rules.ts turns what it sees into episodes (face
 * missing, another person, camera covered, looking away, a voice while the
 * lips are still). Frames never leave the browser; only the episodes do.
 *
 * `report: false` (the check page) only reports what it sees, to show the
 * face row; `report: true` (the room) also writes the integrity log.
 */
import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

import type { FaceLandmarker } from '@mediapipe/tasks-vision'

import { eyesFrom, headPose, VisionTracker } from '@/lib/interviews/vision-rules'
import type { Context, FaceObs, FrameObs } from '@/lib/interviews/vision-rules'

import { monitor } from './monitor'

const EVERY_MS = 333
/** Keep the analysis under about a quarter of one core: wait at least 4× as long as an analysis takes. */
const DUTY = 4
const SLOWEST_MS = 2000
/** Typed within this long: looking down is normal. */
const TYPING_MS = 4000

let loading: Promise<FaceLandmarker> | null = null

/** A real graphics card? Software rendering (no GPU drivers, VMs, some remote desktops) is slower than the CPU path. */
function hasGpu(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return false
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER))
    return !/swiftshader|llvmpipe|software|basic render/i.test(renderer)
  } catch {
    return false
  }
}

/** How long one analysis takes, on average (for performance checks). */
const timing = { frames: 0, ms: 0, delegate: '' }
if (typeof window !== 'undefined') (window as unknown as { __ivVision?: typeof timing }).__ivVision = timing

/** The model, loaded once per page (GPU when there is a real one, otherwise CPU). */
function landmarker(): Promise<FaceLandmarker> {
  loading ??= (async () => {
    const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision')
    const files = await FilesetResolver.forVisionTasks('/mediapipe/wasm')
    const opts = (delegate: 'GPU' | 'CPU') => ({
      baseOptions: { modelAssetPath: '/mediapipe/face_landmarker.task', delegate },
      runningMode: 'VIDEO' as const,
      numFaces: 3,
      minFaceDetectionConfidence: 0.5,
      minFacePresenceConfidence: 0.5,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
    })
    if (hasGpu()) {
      try {
        const lm = await FaceLandmarker.createFromOptions(files, opts('GPU'))
        timing.delegate = 'GPU'
        return lm
      } catch {
        /* fall back to the CPU */
      }
    }
    timing.delegate = 'CPU'
    return FaceLandmarker.createFromOptions(files, opts('CPU'))
  })()
  loading.catch(() => {
    loading = null
  })
  return loading
}

export type VisionStatus = 'loading' | 'ready' | 'unavailable'

export interface VisionView {
  status: VisionStatus
  /** Faces in recent frames: 'one' when steadily one, 'none' or 'many' otherwise; null until known. */
  faces: 'one' | 'none' | 'many' | null
  /** The camera is too dark to see. */
  dark: boolean
}

export function useVision(
  video: RefObject<HTMLVideoElement | null>,
  opts: { on: boolean; report: boolean; ctx?: () => Omit<Context, 'typing'> },
): VisionView {
  const [view, setView] = useState<VisionView>({ status: 'loading', faces: null, dark: false })
  const ctxRef = useRef(opts.ctx)
  useEffect(() => {
    ctxRef.current = opts.ctx
  })
  const lastKey = useRef(0)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as Element | null)?.closest?.('input, textarea, [contenteditable="true"]')) lastKey.current = Date.now()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  useEffect(() => {
    if (!opts.on) return
    let stop = false
    let timer: ReturnType<typeof setTimeout> | null = null
    const tracker = new VisionTracker()
    const recent: number[] = []
    const canvas = document.createElement('canvas')
    canvas.width = 32
    canvas.height = 24
    const g = canvas.getContext('2d', { willReadFrequently: true })

    const brightness = (v: HTMLVideoElement) => {
      if (!g) return { lum: 128, contrast: 40 }
      g.drawImage(v, 0, 0, 32, 24)
      const px = g.getImageData(0, 0, 32, 24).data
      let sum = 0
      let sq = 0
      const n = px.length / 4
      for (let i = 0; i < px.length; i += 4) {
        const y = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]
        sum += y
        sq += y * y
      }
      const lum = sum / n
      return { lum, contrast: Math.sqrt(Math.max(0, sq / n - lum * lum)) }
    }

    const apply = (actions: ReturnType<VisionTracker['observe']>) => {
      if (!opts.report) return
      for (const a of actions) {
        if (a.kind === 'begin') monitor.begin(`vision:${a.key}`, a.type, a.details, a.at)
        else if (a.kind === 'end') monitor.end(`vision:${a.key}`, a.at)
        else monitor.nudge(a.text)
      }
    }

    void landmarker()
      .then((lm) => {
        if (stop) return
        setView((v) => ({ ...v, status: 'ready' }))
        let lastTs = 0
        /** Recent analysis time (ms), ignoring the slow first frames while the model warms up. */
        let recentMs = 0
        let seen = 0
        const tick = () => {
          if (stop) return
          timer = setTimeout(tick, Math.min(SLOWEST_MS, Math.max(EVERY_MS, recentMs * DUTY)))
          const v = video.current
          if (!v || v.readyState < 2 || !v.videoWidth || document.hidden) return
          const ts = Math.max(lastTs + 1, performance.now())
          lastTs = ts
          let r
          const t0 = performance.now()
          try {
            r = lm.detectForVideo(v, ts)
          } catch {
            return
          }
          const took = performance.now() - t0
          timing.ms = (timing.ms * timing.frames + took) / (timing.frames + 1)
          timing.frames++
          seen++
          if (seen > 3) recentMs = recentMs ? recentMs * 0.8 + took * 0.2 : took
          ;(timing as typeof timing & { recentMs?: number }).recentMs = Math.round(recentMs)
          const faces: FaceObs[] = r.faceLandmarks.map((pts, i) => {
            let minX = 1, maxX = 0, minY = 1, maxY = 0
            for (const p of pts) {
              if (p.x < minX) minX = p.x
              if (p.x > maxX) maxX = p.x
              if (p.y < minY) minY = p.y
              if (p.y > maxY) maxY = p.y
            }
            const shapes: Record<string, number> = {}
            for (const c of r.faceBlendshapes[i]?.categories ?? []) shapes[c.categoryName] = c.score
            const pose = r.facialTransformationMatrixes[i] ? headPose(r.facialTransformationMatrixes[i].data) : { yaw: 0, pitch: 0 }
            return {
              cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, size: maxX - minX, ...pose,
              eyes: eyesFrom(shapes), jaw: shapes.jawOpen ?? 0, blink: Math.max(shapes.eyeBlinkLeft ?? 0, shapes.eyeBlinkRight ?? 0),
            }
          })
          const frame: FrameObs = { ...brightness(v), faces }
          const now = Date.now()
          const ctx = ctxRef.current?.() ?? { interviewerSpeaking: false, level: 0 }
          apply(tracker.observe(frame, now, { ...ctx, typing: now - lastKey.current < TYPING_MS }))
          // Steady over the last two seconds, for the check page's face row.
          recent.push(faces.length)
          if (recent.length > 6) recent.shift()
          const ones = recent.filter((n) => n === 1).length
          const nones = recent.filter((n) => n === 0).length
          const steady = recent.length >= 4 ? (ones >= 4 ? 'one' : nones >= 4 ? 'none' : recent.filter((n) => n > 1).length >= 3 ? 'many' : null) : null
          const dark = frame.lum < 18 || frame.contrast < 5
          setView((cur) => (cur.faces === (steady ?? cur.faces) && cur.dark === dark ? cur : { ...cur, faces: steady ?? cur.faces, dark }))
        }
        tick()
      })
      .catch(() => {
        if (stop) return
        setView((v) => ({ ...v, status: 'unavailable' }))
        if (opts.report) monitor.emit('camera.analysis_unavailable')
      })

    return () => {
      stop = true
      if (timer) clearTimeout(timer)
      apply(tracker.finish(Date.now()))
    }
    // The options are read when it starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opts.on, opts.report, video])

  return view
}
