/**
 * The face rules (lib/interviews/vision-rules.ts) on made-up frames: what
 * starts an episode, and, as importantly, what doesn't (a glance, a poster,
 * looking down while typing, the interviewer's voice).
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

const { VisionTracker, RULES, headPose, eyesFrom } = await import('../lib/interviews/vision-rules.ts')
type FaceObs = import('../lib/interviews/vision-rules.ts').FaceObs
type VisionAction = import('../lib/interviews/vision-rules.ts').VisionAction

const FPS = 3
const STEP = 1000 / FPS
const face = (over: Partial<FaceObs> = {}): FaceObs => ({
  cx: 0.5, cy: 0.45, size: 0.3, yaw: 2, pitch: -3, eyes: { left: 0.1, right: 0.1, up: 0.05, down: 0.1 }, jaw: 0.04, blink: 0.1, ...over,
})
const quiet = { typing: false, interviewerSpeaking: false, level: 0.02 }

/** Run frames for `secs` seconds from time t; returns the actions and the new time. */
function run(tr: InstanceType<typeof VisionTracker>, t: number, secs: number, frame: (i: number) => { faces: FaceObs[]; lum?: number; contrast?: number }, ctx = quiet) {
  const out: VisionAction[] = []
  for (let i = 0; i < secs * FPS; i++) {
    const f = frame(i)
    out.push(...tr.observe({ lum: f.lum ?? 120, contrast: f.contrast ?? 40, faces: f.faces }, t, ctx))
    t += STEP
  }
  return { out, t }
}
const begins = (a: VisionAction[], type: string) => a.filter((x) => x.kind === 'begin' && x.type === type)
/** A tracker that has learned the candidate's normal pose. */
function ready() {
  const tr = new VisionTracker()
  const { t } = run(tr, 0, 8, () => ({ faces: [face()] }))
  assert.equal(tr.calibrated, true)
  return { tr, t }
}

describe('face present or missing', () => {
  test('a second without a face is nothing; a long absence is an episode dated from when it began', () => {
    const { tr, t } = ready()
    const blip = run(tr, t, 1, () => ({ faces: [] }))
    assert.equal(begins(blip.out, 'camera.face_missing').length, 0)
    const back = run(tr, blip.t, 2, () => ({ faces: [face()] }))
    const gone = run(tr, back.t, 7, () => ({ faces: [] }))
    const b = begins(gone.out, 'camera.face_missing')
    assert.equal(b.length, 1)
    assert.ok(Math.abs((b[0] as { at: number }).at - back.t) < STEP + 1, 'dated from the first frame without a face')
    assert.ok(gone.out.some((x) => x.kind === 'nudge'), 'a nudge after a few seconds')
    const ret = run(tr, gone.t, 2, () => ({ faces: [face()] }))
    assert.equal(ret.out.filter((x) => x.kind === 'end').length, 1)
  })

  test('a dark or covered camera is its own episode, not "face missing"', () => {
    const { tr, t } = ready()
    const r = run(tr, t, 4, () => ({ faces: [], lum: 6, contrast: 2 }))
    assert.equal(begins(r.out, 'camera.covered').length, 1)
    assert.equal(begins(r.out, 'camera.face_missing').length, 0)
  })
})

describe('a second person', () => {
  test('a second face that moves on its own is an episode, with a nudge', () => {
    const { tr, t } = ready()
    const r = run(tr, t, 4, (i) => ({ faces: [face(), face({ cx: 0.15 + (i % 4) * 0.01, size: 0.15 })] }))
    const b = begins(r.out, 'camera.multiple_faces')
    assert.equal(b.length, 1)
    assert.deepEqual((b[0] as { details?: unknown }).details, { count: 2 })
    assert.ok(r.out.some((x) => x.kind === 'nudge' && /Only you/.test(x.text)))
  })

  test('a poster or photo (a face that never moves relative to you, never blinks) is ignored', () => {
    const { tr, t } = ready()
    const r = run(tr, t, 10, () => ({ faces: [face(), face({ cx: 0.85, cy: 0.3, size: 0.08, blink: 0 })] }))
    assert.equal(begins(r.out, 'camera.multiple_faces').length, 0)
  })

  test('a face that flickers in for a frame or two is ignored', () => {
    const { tr, t } = ready()
    const r = run(tr, t, 6, (i) => ({ faces: i % 9 === 0 ? [face(), face({ cx: 0.2 + i * 0.01 })] : [face()] }))
    assert.equal(begins(r.out, 'camera.multiple_faces').length, 0)
  })
})

describe('attention', () => {
  test('a glance away while thinking is not counted; a long look away is', () => {
    const { tr, t } = ready()
    const glance = run(tr, t, 2, () => ({ faces: [face({ yaw: 40 })] }))
    assert.equal(begins(glance.out, 'gaze.looking_away').length, 0)
    const back = run(tr, glance.t, 2, () => ({ faces: [face()] }))
    const long = run(tr, back.t, 8, () => ({ faces: [face({ yaw: -45 })] }))
    const b = begins(long.out, 'gaze.looking_away')
    assert.equal(b.length, 1)
    assert.deepEqual((b[0] as { details?: unknown }).details, { direction: 'side' })
  })

  test('looking down while typing is normal; looking down without typing counts', () => {
    const { tr, t } = ready()
    const typing = run(tr, t, 8, () => ({ faces: [face({ pitch: -35, eyes: { left: 0, right: 0, up: 0, down: 0.8 } })] }), { ...quiet, typing: true })
    assert.equal(begins(typing.out, 'gaze.looking_away').length, 0)
    const reading = run(tr, typing.t, 8, () => ({ faces: [face({ pitch: -35, eyes: { left: 0, right: 0, up: 0, down: 0.8 } })] }))
    assert.equal(begins(reading.out, 'gaze.looking_away').length, 1)
  })

  test('the baseline is this camera’s: a camera placed to the side is not "looking away"', () => {
    const tr = new VisionTracker()
    const r = run(tr, 0, 20, () => ({ faces: [face({ yaw: 35, pitch: -18 })] }))
    assert.equal(begins(r.out, 'gaze.looking_away').length, 0)
  })
})

describe('a voice while the lips are still', () => {
  test('counts only when lips are still, and never while the interviewer talks', () => {
    const { tr, t } = ready()
    const loud = { ...quiet, level: 0.3 }
    const talking = run(tr, t, 4, (i) => ({ faces: [face({ jaw: i % 2 ? 0.35 : 0.05 })] }), loud)
    assert.equal(begins(talking.out, 'audio.speech_without_lips').length, 0, 'their own speech')
    const echo = run(tr, talking.t, 4, () => ({ faces: [face()] }), { ...loud, interviewerSpeaking: true })
    assert.equal(begins(echo.out, 'audio.speech_without_lips').length, 0, 'the interviewer’s voice')
    const other = run(tr, echo.t, 4, () => ({ faces: [face()] }), loud)
    assert.equal(begins(other.out, 'audio.speech_without_lips').length, 1, 'someone else talking')
  })
})

describe('reading the model', () => {
  test('head pose from the transformation matrix', () => {
    const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -40, 1]
    const p = headPose(I)
    assert.ok(Math.abs(p.yaw) < 1e-9 && Math.abs(p.pitch) < 1e-9)
    // 30° about the vertical axis (column-major).
    const a = (30 * Math.PI) / 180
    const yawed = [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, -40, 1]
    assert.ok(Math.abs(Math.abs(headPose(yawed).yaw) - 30) < 0.01)
  })

  test('eye direction from the blendshapes, from the subject’s side', () => {
    const e = eyesFrom({ eyeLookOutLeft: 0.8, eyeLookInRight: 0.6, eyeLookDownLeft: 0.1, eyeLookDownRight: 0.1 })
    assert.ok(Math.abs(e.left - 0.7) < 1e-9)
    assert.equal(e.right, 0)
    assert.ok(Math.abs(e.down - 0.1) < 1e-9)
  })

  test('closing the room closes open episodes', () => {
    const { tr, t } = ready()
    const r = run(tr, t, 5, () => ({ faces: [] }))
    assert.equal(begins(r.out, 'camera.face_missing').length, 1)
    assert.equal(tr.finish(r.t).filter((x) => x.kind === 'end').length, 1)
    assert.ok(RULES.away.startMs >= 3000, 'looking away needs a few seconds before it counts')
  })
})
