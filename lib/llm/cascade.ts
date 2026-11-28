/**
 * The cascade: every task tries the free ways first and pays for AI last.
 *
 *   cache → rules/scrapers → shared memory (what other users taught us)
 *     → Haiku → Sonnet (premium only)
 *
 * Each step returns an answer with a confidence (0–1) or null ("can't").
 * The first answer at or above the threshold wins. When an AI step wins, the
 * task's `learn` hook can save what it worked out as a rule, so the next time
 * a free step answers. Which step answered is counted per task and day, so the
 * Settings → AI page can show where AI is still needed.
 */
import { generateJson } from './provider'
import type { LlmRequest } from './errors'

export type StepTier = 'cache' | 'rules' | 'shared' | 'haiku' | 'sonnet'
export const FREE_TIERS: ReadonlySet<StepTier> = new Set(['cache', 'rules', 'shared'])

export interface Answer<T> {
  value: T
  /** 0–1. Rules that are sure return 1. */
  confidence: number
}

export interface Step<T> {
  name: string
  tier: StepTier
  run: () => Promise<Answer<T> | null> | Answer<T> | null
}

export interface CascadeResult<T> {
  value: T
  step: string
  tier: StepTier
  confidence: number
  /** True when no step reached the threshold and this is the best of the rest. */
  lowConfidence: boolean
}

export interface CascadeOptions<T> {
  /** Minimum confidence to accept an answer. Default 0.7. */
  threshold?: number
  /** Called when an AI step wins, to turn its answer into a free rule. */
  learn?: (value: T, step: string) => Promise<void> | void
  /** Called once per run with the tier that answered. Default: count it in the kv table. `null` turns it off. */
  record?: ((task: string, step: StepTier | 'none') => Promise<void> | void) | null
  /** Called when a step throws; the cascade moves on. */
  onError?: (step: string, error: unknown) => void
}

export async function cascade<T>(task: string, steps: Step<T>[], opts: CascadeOptions<T> = {}): Promise<CascadeResult<T> | null> {
  const threshold = opts.threshold ?? 0.7
  const record = opts.record === undefined ? recordHit : opts.record
  const count = async (tier: StepTier | 'none') => {
    try {
      await record?.(task, tier)
    } catch (e) {
      opts.onError?.('record', e)
    }
  }
  let best: (CascadeResult<T> & { confidence: number }) | null = null
  for (const s of steps) {
    let a: Answer<T> | null = null
    try {
      a = await s.run()
    } catch (e) {
      opts.onError?.(s.name, e)
      continue
    }
    if (!a) continue
    const confidence = Math.max(0, Math.min(1, a.confidence))
    if (confidence >= threshold) {
      await count(s.tier)
      if (!FREE_TIERS.has(s.tier) && opts.learn) {
        try {
          await opts.learn(a.value, s.name)
        } catch (e) {
          opts.onError?.(`${s.name}:learn`, e)
        }
      }
      return { value: a.value, step: s.name, tier: s.tier, confidence, lowConfidence: false }
    }
    if (!best || confidence > best.confidence) best = { value: a.value, step: s.name, tier: s.tier, confidence, lowConfidence: true }
  }
  await count(best ? best.tier : 'none')
  return best
}

/**
 * An AI step backed by generateJson. A manual-mode result counts as "can't",
 * so the cascade falls through instead of blocking. The model is chosen by the
 * request's purpose (lib/llm/models.ts).
 */
export function aiStep<T>(
  name: string,
  tier: 'haiku' | 'sonnet',
  req: () => LlmRequest,
  validate: (raw: unknown) => T,
  confidence: (value: T) => number = () => 0.9,
): Step<T> {
  return {
    name,
    tier,
    run: async () => {
      const r = await generateJson(req(), validate)
      if (r.kind !== 'data') return null
      return { value: r.data, confidence: confidence(r.data) }
    },
  }
}

// ---------- counting which step answered ----------

export type CascadeStats = Record<string, Record<string, Partial<Record<StepTier | 'none', number>>>>

const STATS_KEY = 'cascade.stats'
const KEEP_DAYS = 30

/** Add one hit to a stats object (pure; returns a new object). */
export function addHit(stats: CascadeStats, day: string, task: string, step: StepTier | 'none'): CascadeStats {
  const next: CascadeStats = { ...stats, [day]: { ...(stats[day] ?? {}) } }
  const t = { ...(next[day][task] ?? {}) }
  t[step] = (t[step] ?? 0) + 1
  next[day][task] = t
  for (const d of Object.keys(next).sort().slice(0, -KEEP_DAYS)) delete next[d]
  return next
}

/** Share of answers that cost nothing, over the given stats. */
export function freeShare(stats: CascadeStats): { free: number; ai: number; share: number } {
  let free = 0
  let ai = 0
  for (const day of Object.values(stats)) {
    for (const task of Object.values(day)) {
      for (const [tier, n] of Object.entries(task)) {
        if (FREE_TIERS.has(tier as StepTier)) free += n ?? 0
        else if (tier !== 'none') ai += n ?? 0
      }
    }
  }
  return { free, ai, share: free + ai ? free / (free + ai) : 1 }
}

/** The default recorder: counts in the kv table, per local day. */
export async function recordHit(task: string, step: StepTier | 'none'): Promise<void> {
  const { kvGetSystem: kvGet, kvSetSystem: kvSet } = await import('@/lib/tasks/queue')
  const { localDay } = await import('@/lib/courses')
  const cur = (await kvGet<CascadeStats>(STATS_KEY))?.value ?? {}
  await kvSet(STATS_KEY, addHit(cur, localDay(), task, step))
}

export async function loadStats(): Promise<CascadeStats> {
  const { kvGetSystem: kvGet } = await import('@/lib/tasks/queue')
  return (await kvGet<CascadeStats>(STATS_KEY))?.value ?? {}
}
