/**
 * Turning what the face model sees, a few times a second, into integrity
 * episodes. Pure logic (no browser, no model), so every rule is testable with
 * made-up frames. The browser side (components/interviews/integrity/useVision)
 * runs the model and feeds `observe()`.
 *
 * The rules are deliberately forgiving: nothing is decided from one frame,
 * every episode must last a while before it starts, a person must look away
 * for a while before it counts, looking down while typing is normal, and a
 * second "face" that never moves relative to you (a poster, a photo) is not a
 * person. The integrity score (integrity.ts) then ignores short episodes.
 */
import type { EventType } from './integrity'

/** One analysed frame. Coordinates are 0–1 of the frame. */
export interface FrameObs {
  /** Mean brightness 0–255 and its spread (a covered camera is dark or flat). */
  lum: number
  contrast: number
  faces: FaceObs[]
}

export interface FaceObs {
  cx: number
  cy: number
  /** Width of the face box (bigger = closer). */
  size: number
  /** Head turn in degrees: yaw (+ = their left), pitch (+ = up). */
  yaw: number
  pitch: number
  /** Where the eyes point, from the eye blendshapes (0–1 each). */
  eyes: { left: number; right: number; up: number; down: number }
  /** Jaw open 0–1 (lips moving when it varies). */
  jaw: number
  /** Eyes closed 0–1 (a blink is a sign of a live face). */
  blink: number
}

/** What else is going on in the room. */
export interface Context {
  /** The candidate typed in the last few seconds (looking down is normal). */
  typing: boolean
  /** The interviewer is talking (their voice may reach the microphone). */
  interviewerSpeaking: boolean
  /** Microphone level 0–1. */
  level: number
}

export type VisionAction =
  | { kind: 'begin'; key: string; type: EventType; at: number; details?: Record<string, string | number | boolean> }
  | { kind: 'end'; key: string; at: number }
  | { kind: 'nudge'; text: string }

/** The tunables, in one place. */
export const RULES = {
  /** Frames to learn how this camera sees the candidate (≈ 7 s at 3 fps). */
  calibrate: 20,
  dark: { lum: 18, contrast: 5, startMs: 2000, endMs: 1000 },
  missing: { startMs: 1500, endMs: 1000, nudgeMs: 5000 },
  /** A second face must be there most of the time over this window, and move on its own. */
  extra: { windowMs: 3000, share: 0.7, relMove: 0.012, blink: 0.5, endMs: 2000, nudgeMs: 0 },
  away: { yaw: 28, pitchDown: -20, pitchUp: 22, eyes: 0.62, startMs: 4000, endMs: 1500, nudgeMs: 20_000 },
  /** A voice while the lips stay still. */
  voice: { level: 0.12, jawStill: 0.035, startMs: 1500, endMs: 1500 },
} as const

type Edge = { since: number | null; open: boolean; lastTrue: number; nudged: boolean; details?: Record<string, string | number | boolean> }
const edge = (): Edge => ({ since: null, open: false, lastTrue: 0, nudged: false })

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length ? s[Math.floor(s.length / 2)] : 0
}

export class VisionTracker {
  private base: { yaw: number; pitch: number } | null = null
  private calib: { yaw: number[]; pitch: number[] } = { yaw: [], pitch: [] }
  private e = { dark: edge(), missing: edge(), extra: edge(), away: edge(), voice: edge() }
  /** Recent second-face sightings, relative to the candidate. */
  private extras: { t: number; dx: number; dy: number; blink: number }[] = []
  private frames: number[] = []
  private jaws: { t: number; v: number }[] = []

  /** The baseline head pose, once learned. */
  get calibrated() {
    return this.base !== null
  }

  /**
   * Step one episode: `cond` is whether its condition holds now. Starts after
   * startMs of holding (dated from when it began), ends after endMs of not.
   */
  private step(
    key: keyof VisionTracker['e'], cond: boolean, t: number, startMs: number, endMs: number,
    type: EventType, out: VisionAction[], details?: Edge['details'],
  ) {
    const s = this.e[key]
    if (cond) {
      s.lastTrue = t
      s.since ??= t
      if (details) s.details = details
      if (!s.open && t - s.since >= startMs) {
        s.open = true
        out.push({ kind: 'begin', key, type, at: s.since, ...(s.details ? { details: s.details } : {}) })
      }
    } else if (s.since !== null && t - s.lastTrue >= endMs) {
      if (s.open) out.push({ kind: 'end', key, at: s.lastTrue })
      this.e[key] = edge()
    }
  }

  private openFor(key: keyof VisionTracker['e'], t: number) {
    const s = this.e[key]
    return s.open && s.since !== null ? t - s.since : 0
  }

  private nudgeOnce(key: keyof VisionTracker['e'], afterMs: number, t: number, text: string, out: VisionAction[]) {
    const s = this.e[key]
    if (s.open && !s.nudged && this.openFor(key, t) >= afterMs) {
      s.nudged = true
      out.push({ kind: 'nudge', text })
    }
  }

  /** Feed one frame at time t (ms). Returns what happened. */
  observe(f: FrameObs, t: number, ctx: Context): VisionAction[] {
    const out: VisionAction[] = []
    this.frames.push(t)
    const R = RULES

    // The camera is covered or dark: nothing else can be judged.
    const dark = f.lum < R.dark.lum || f.contrast < R.dark.contrast
    this.step('dark', dark, t, R.dark.startMs, R.dark.endMs, 'camera.covered', out)
    if (dark) {
      this.step('missing', false, t, 0, 0, 'camera.face_missing', out)
      return out
    }

    // The candidate: the largest face.
    const faces = [...f.faces].sort((a, b) => b.size - a.size)
    const me = faces[0]
    this.step('missing', !me, t, R.missing.startMs, R.missing.endMs, 'camera.face_missing', out)
    this.nudgeOnce('missing', R.missing.nudgeMs, t, 'We can’t see your face. Please stay in front of the camera.', out)

    // Another face that is really there: seen most of the time, and moving on its own.
    for (const o of faces.slice(1)) {
      if (me) this.extras.push({ t, dx: o.cx - me.cx, dy: o.cy - me.cy, blink: o.blink })
    }
    this.extras = this.extras.filter((x) => t - x.t <= R.extra.windowMs)
    const windowFrames = this.frames.filter((x) => t - x <= R.extra.windowMs).length
    this.frames = this.frames.filter((x) => t - x <= R.extra.windowMs)
    const seenShare = windowFrames ? new Set(this.extras.map((x) => x.t)).size / windowFrames : 0
    const spread = (xs: number[]) => (xs.length > 1 ? Math.max(...xs) - Math.min(...xs) : 0)
    const moving = spread(this.extras.map((x) => x.dx)) > R.extra.relMove || spread(this.extras.map((x) => x.dy)) > R.extra.relMove
    const blinked = this.extras.some((x) => x.blink > R.extra.blink)
    const extra = Boolean(me) && this.extras.length >= 4 && seenShare >= R.extra.share && (moving || blinked)
    this.step('extra', extra, t, 0, R.extra.endMs, 'camera.multiple_faces', out, { count: faces.length })
    if (extra && !this.e.extra.nudged && this.e.extra.open) {
      this.e.extra.nudged = true
      out.push({ kind: 'nudge', text: 'Only you should be in view during the interview.' })
    }

    if (!me) {
      this.step('away', false, t, 0, 0, 'gaze.looking_away', out)
      this.step('voice', false, t, 0, 0, 'audio.speech_without_lips', out)
      return out
    }

    // Learn how this camera sees them looking at the screen.
    if (!this.base) {
      this.calib.yaw.push(me.yaw)
      this.calib.pitch.push(me.pitch)
      if (this.calib.yaw.length >= R.calibrate) this.base = { yaw: median(this.calib.yaw), pitch: median(this.calib.pitch) }
    } else {
      const yaw = me.yaw - this.base.yaw
      const pitch = me.pitch - this.base.pitch
      const eyesSide = Math.max(me.eyes.left, me.eyes.right)
      let dir: string | null = null
      // Left and right aren't told apart: which is which depends on the camera, and it doesn't matter here.
      if (Math.abs(yaw) > R.away.yaw || eyesSide > R.away.eyes) dir = 'side'
      else if (pitch > R.away.pitchUp || me.eyes.up > R.away.eyes) dir = 'up'
      else if ((pitch < R.away.pitchDown || me.eyes.down > R.away.eyes) && !ctx.typing) dir = 'down'
      this.step('away', dir !== null, t, R.away.startMs, R.away.endMs, 'gaze.looking_away', out, dir ? { direction: dir } : undefined)
      this.nudgeOnce('away', R.away.nudgeMs, t, 'Please keep your attention on the interview.', out)
    }

    // A voice while their lips stay still (not while the interviewer talks).
    this.jaws.push({ t, v: me.jaw })
    this.jaws = this.jaws.filter((x) => t - x.t <= 1200)
    const still = spread(this.jaws.map((x) => x.v)) < R.voice.jawStill && me.jaw < 0.12
    const voice = ctx.level > R.voice.level && !ctx.interviewerSpeaking && still
    this.step('voice', voice, t, R.voice.startMs, R.voice.endMs, 'audio.speech_without_lips', out)
    return out
  }

  /** Close whatever is open (the room is closing). */
  finish(t: number): VisionAction[] {
    const out: VisionAction[] = []
    for (const key of Object.keys(this.e) as (keyof VisionTracker['e'])[]) {
      if (this.e[key].open) out.push({ kind: 'end', key, at: Math.min(t, this.e[key].lastTrue || t) })
      this.e[key] = edge()
    }
    return out
  }
}

/**
 * Head turn from MediaPipe's facial transformation matrix (4×4, column-major):
 * yaw (left/right) and pitch (up/down), in degrees.
 */
export function headPose(m: number[]): { yaw: number; pitch: number } {
  // Rotation part, column-major: r[row][col] = m[col * 4 + row].
  const r20 = m[2]
  const r21 = m[6]
  const r22 = m[10]
  const deg = 180 / Math.PI
  const yaw = Math.asin(Math.max(-1, Math.min(1, -r20))) * deg
  const pitch = Math.atan2(r21, r22) * deg
  return { yaw, pitch }
}

/** Where the eyes point, from the 52 blendshapes (by name). Left/right are the subject's. */
export function eyesFrom(b: Record<string, number>): FaceObs['eyes'] {
  const avg = (a: string, c: string) => ((b[a] ?? 0) + (b[c] ?? 0)) / 2
  return {
    // Looking to their left: the left eye looks out, the right eye looks in.
    left: avg('eyeLookOutLeft', 'eyeLookInRight'),
    right: avg('eyeLookInLeft', 'eyeLookOutRight'),
    up: avg('eyeLookUpLeft', 'eyeLookUpRight'),
    down: avg('eyeLookDownLeft', 'eyeLookDownRight'),
  }
}
