/**
 * Interview integrity: what can be observed during an interview, how a
 * reported observation is checked, and how observations add up to a risk band.
 * Shared by the browser (which reports) and the server (which checks, stores
 * and scores). No server imports here.
 *
 * Principles (docs/INTERVIEW_INTEGRITY_PLAN.md):
 *   - events carry metadata only: never typed text, clipboard content, audio or video
 *   - severity is worked out here from the type and duration, never taken from the browser
 *   - one event is an observation, not a verdict; the score combines several,
 *     caps each category, and rewards corroboration across categories
 *   - nothing is decided automatically: the bands end at "needs review"
 */

export type Category = 'clipboard' | 'keyboard' | 'browser' | 'display' | 'camera' | 'gaze' | 'audio' | 'network' | 'session'
export type Severity = 'info' | 'warning' | 'suspicious' | 'critical'
export type RiskBand = 'low' | 'medium' | 'high' | 'review'

interface Spec {
  /** What the report says. */
  label: string
  /** Points at full weight. */
  weight: number
  /** For episodes: the duration at which the full weight applies (shorter counts proportionally). 0 = an instant event. */
  fullAt: number
  /** Episodes shorter than this count for nothing (a glance, a blink). */
  minMs?: number
  /** Only the server may record it. */
  server?: boolean
  /** Severity from the duration. */
  severity: (ms: number) => Severity
}

const fixed = (s: Severity) => () => s
const byMs = (steps: [number, Severity][], base: Severity) => (ms: number) => steps.reduce<Severity>((acc, [at, s]) => (ms >= at ? s : acc), base)

export const EVENTS = {
  'clipboard.paste_blocked': { label: 'Tried to paste', weight: 8, fullAt: 0, severity: fixed('suspicious') },
  'clipboard.drop_blocked': { label: 'Tried to drop text or a file in', weight: 8, fullAt: 0, severity: fixed('suspicious') },
  'clipboard.copy_blocked': { label: 'Tried to copy', weight: 4, fullAt: 0, severity: fixed('warning') },
  'clipboard.cut_blocked': { label: 'Tried to cut', weight: 4, fullAt: 0, severity: fixed('warning') },
  'keyboard.shortcut': { label: 'Used a blocked shortcut', weight: 3, fullAt: 0, severity: fixed('warning') },
  // Weak on its own: dictation tools and autofill can do this too.
  'keyboard.large_insert': { label: 'Text appeared without typing', weight: 4, fullAt: 0, severity: fixed('warning') },
  'browser.focus_lost': {
    label: 'Left the interview window', weight: 12, fullAt: 60_000, minMs: 1500,
    severity: byMs([[5_000, 'suspicious'], [60_000, 'critical']], 'warning'),
  },
  'browser.fullscreen_exit': { label: 'Left full screen', weight: 8, fullAt: 30_000, severity: byMs([[30_000, 'critical']], 'suspicious') },
  'browser.context_menu': { label: 'Opened the right-click menu', weight: 1, fullAt: 0, severity: fixed('info') },
  'display.multiple_screens': { label: 'More than one screen connected', weight: 20, fullAt: 0, severity: fixed('critical') },
  'display.screens_changed': { label: 'Screens connected or disconnected', weight: 6, fullAt: 0, severity: fixed('suspicious') },
  'camera.face_missing': {
    label: 'Face not visible', weight: 12, fullAt: 60_000, minMs: 3000,
    severity: byMs([[15_000, 'suspicious'], [120_000, 'critical']], 'warning'),
  },
  'camera.multiple_faces': {
    label: 'More than one face in view', weight: 20, fullAt: 10_000, minMs: 2000,
    severity: byMs([[10_000, 'critical']], 'suspicious'),
  },
  'camera.covered': { label: 'Camera covered or dark', weight: 12, fullAt: 30_000, minMs: 3000, severity: byMs([[30_000, 'critical']], 'suspicious') },
  // The face checks couldn't run (old browser, blocked graphics, or tampering): nothing on camera could be verified.
  'camera.analysis_unavailable': { label: 'Face checks couldn’t run', weight: 10, fullAt: 0, severity: fixed('suspicious') },
  'camera.stopped': { label: 'Camera stopped', weight: 15, fullAt: 30_000, severity: byMs([[15_000, 'critical']], 'suspicious') },
  'gaze.looking_away': {
    label: 'Looking away from the screen', weight: 8, fullAt: 60_000, minMs: 8000,
    severity: byMs([[30_000, 'suspicious']], 'warning'),
  },
  'audio.speech_without_lips': {
    label: 'A voice while your lips weren’t moving', weight: 12, fullAt: 20_000, minMs: 2500,
    severity: byMs([[10_000, 'suspicious']], 'warning'),
  },
  'audio.mic_stopped': { label: 'Microphone stopped', weight: 12, fullAt: 30_000, severity: byMs([[15_000, 'critical']], 'suspicious') },
  'network.offline': { label: 'Went offline', weight: 2, fullAt: 60_000, minMs: 5000, severity: fixed('info') },
  'network.heartbeat_gap': { label: 'Lost contact with the interview', weight: 4, fullAt: 120_000, server: true, severity: byMs([[120_000, 'suspicious']], 'warning') },
  'session.left_room': { label: 'Left the interview room', weight: 10, fullAt: 120_000, server: true, severity: byMs([[60_000, 'suspicious'], [300_000, 'critical']], 'warning') },
  'session.tab_takeover': { label: 'Moved the interview to another tab', weight: 4, fullAt: 0, server: true, severity: fixed('warning') },
  'session.telemetry_stopped': { label: 'Monitoring stopped reporting', weight: 25, fullAt: 0, server: true, severity: fixed('critical') },
} as const satisfies Record<string, Spec>

export type EventType = keyof typeof EVENTS
export const isEventType = (t: unknown): t is EventType => typeof t === 'string' && Object.hasOwn(EVENTS, t)
export const categoryOf = (t: EventType) => t.split('.')[0] as Category
export const eventLabel = (t: EventType) => EVENTS[t].label
export const severityOf = (t: EventType, ms = 0): Severity => (EVENTS[t] as Spec).severity(ms)

/** What the browser sends. Details are small and never free text. */
export interface EventInput {
  /** Unique per event (a re-sent batch is ignored). */
  id: string
  type: EventType
  /** When it started (ISO). */
  at: string
  /** Episodes: how long it lasted (ms). */
  ms?: number
  /** Model-based events: 0–1. */
  confidence?: number
  details?: Record<string, string | number | boolean>
}

/** An event as stored and shown. */
export interface IntegrityEvent extends EventInput {
  category: Category
  severity: Severity
  source: 'browser' | 'server'
}

export const MAX_BATCH = 50
export const MAX_EVENTS_PER_INTERVIEW = 3000
const MAX_MS = 6 * 3600_000
const ID = /^[A-Za-z0-9_-]{8,64}$/
const DETAIL_KEY = /^[a-z_]{1,24}$/
/** Detail strings are codes ("editor", "ctrl+v"), never text someone typed. */
const DETAIL_STR = /^[a-z0-9_+.:-]{0,32}$/

function cleanDetails(v: unknown): EventInput['details'] | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined
  const out: Record<string, string | number | boolean> = {}
  for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, 6)) {
    if (!DETAIL_KEY.test(k)) continue
    if (typeof x === 'boolean') out[k] = x
    else if (typeof x === 'number' && Number.isFinite(x)) out[k] = Math.round(x * 1000) / 1000
    else if (typeof x === 'string' && DETAIL_STR.test(x)) out[k] = x
  }
  return Object.keys(out).length ? out : undefined
}

/**
 * Check a batch from the browser against the interview's time window. Bad
 * entries are dropped (not the whole batch); server-only types are refused.
 */
export function cleanEvents(raw: unknown, window: { from: number; to: number }): EventInput[] {
  if (!Array.isArray(raw)) return []
  const out: EventInput[] = []
  for (const r of raw.slice(0, MAX_BATCH)) {
    const o = (r && typeof r === 'object' ? r : null) as Record<string, unknown> | null
    if (!o || typeof o.id !== 'string' || !ID.test(o.id) || !isEventType(o.type) || (EVENTS[o.type] as Spec).server) continue
    const at = Date.parse(String(o.at))
    if (!Number.isFinite(at) || at < window.from - 60_000 || at > window.to + 60_000) continue
    const ms = o.ms == null ? undefined : Math.max(0, Math.min(MAX_MS, Math.round(Number(o.ms) || 0)))
    const confidence = o.confidence == null ? undefined : Math.max(0, Math.min(1, Number(o.confidence) || 0))
    out.push({
      id: o.id, type: o.type, at: new Date(at).toISOString(),
      ...(ms !== undefined ? { ms } : {}), ...(confidence !== undefined ? { confidence } : {}),
      ...(cleanDetails(o.details) ? { details: cleanDetails(o.details) } : {}),
    })
  }
  return out
}

// ---------- the risk score ----------

/** No single category can push the score past this. */
export const CATEGORY_CAP = 30
/** Events from different categories this close together corroborate each other. */
export const CORROBORATION_MS = 60_000
const CORROBORATION = 1.5
/** The nth repeat of a minor event counts for less. */
const MINOR_DECAY = 0.7

export interface Integrity {
  score: number
  band: RiskBand
  /** Points per category, after the cap. */
  byCategory: Partial<Record<Category, number>>
  /** The events that made it "needs review". */
  critical: IntegrityEvent[]
  counts: Partial<Record<Severity, number>>
}

/** Points for one event on its own. */
export function pointsOf(e: Pick<IntegrityEvent, 'type' | 'ms'>): number {
  const s = EVENTS[e.type] as Spec
  if (s.minMs && (e.ms ?? 0) < s.minMs) return 0
  return s.fullAt ? s.weight * Math.min(1, (e.ms ?? 0) / s.fullAt) : s.weight
}

const bandOf = (score: number): RiskBand => (score >= 50 ? 'high' : score >= 20 ? 'medium' : 'low')

/**
 * Combine the observations. A single tab switch or glance scores little;
 * repeated or corroborated issues add up; any critical event means a person
 * should look ("review"), whatever the score.
 */
export function integrityOf(events: IntegrityEvent[]): Integrity {
  const sorted = [...events].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  const seen = new Map<EventType, number>()
  const raw: Partial<Record<Category, number>> = {}
  const counts: Partial<Record<Severity, number>> = {}
  const critical: IntegrityEvent[] = []
  const strong = sorted.filter((e) => pointsOf(e) > 0 && e.category !== 'session' && e.category !== 'network')
  for (const e of sorted) {
    counts[e.severity] = (counts[e.severity] ?? 0) + 1
    if (e.severity === 'critical') critical.push(e)
    let p = pointsOf(e)
    if (!p) continue
    const n = seen.get(e.type) ?? 0
    seen.set(e.type, n + 1)
    if (e.severity === 'info' || e.severity === 'warning') p *= MINOR_DECAY ** n
    const t = Date.parse(e.at)
    const corroborated = strong.some((o) => o !== e && o.category !== e.category && Math.abs(Date.parse(o.at) - t) <= CORROBORATION_MS)
    if (corroborated) p *= CORROBORATION
    raw[e.category] = (raw[e.category] ?? 0) + p
  }
  const byCategory: Partial<Record<Category, number>> = {}
  let score = 0
  for (const [c, v] of Object.entries(raw) as [Category, number][]) {
    byCategory[c] = Math.round(Math.min(CATEGORY_CAP, v) * 10) / 10
    score += Math.min(CATEGORY_CAP, v)
  }
  score = Math.round(score)
  return { score, band: critical.length ? 'review' : bandOf(score), byCategory, critical, counts }
}

export const BAND_LABEL: Record<RiskBand, string> = { low: 'Low risk', medium: 'Medium risk', high: 'High risk', review: 'Needs review' }

/** A short code for a keyboard shortcut (never the text typed). */
export function shortcutCode(e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }): string {
  const mods = [(e.ctrlKey || e.metaKey) && 'ctrl', e.altKey && 'alt', e.shiftKey && 'shift'].filter(Boolean).join('+')
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12)
  return (mods ? `${mods}+${key}` : key).slice(0, 32)
}
