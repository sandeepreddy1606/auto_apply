/**
 * Which Claude model answers which task, and what a call costs.
 *
 * The rule: Haiku 5.5 by default (cheap, fast), Sonnet 5.5 only where the
 * quality of the writing is what the customer pays for. Pure: no I/O.
 *
 * Prices are USD per million tokens (Anthropic first-party API). Haiku 5.5 has
 * a second rate card for prompts over 100K tokens. Cache reads cost 0.1x the
 * input rate; 5-minute cache writes 1.25x.
 */

export type ModelTier = 'haiku' | 'sonnet'
export type Effort = 'low' | 'medium' | 'high'

interface ModelInfo {
  id: string
  label: string
  input: number
  output: number
  /** Rates for prompts over `longAfter` input tokens, when the model has them. */
  long?: { after: number; input: number; output: number }
}

export const MODELS: Record<ModelTier, ModelInfo> = {
  haiku: { id: 'claude-haiku-5-5', label: 'Haiku 5.5', input: 0.1, output: 0.5, long: { after: 100_000, input: 0.5, output: 2.5 } },
  sonnet: { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5', input: 2, output: 10 },
}

export interface Route {
  tier: ModelTier
  effort: Effort
  /** Extraction and form-filling don't need reasoning; turning it off saves output tokens. */
  thinking: boolean
  maxTokens: number
}

const HAIKU_FAST: Route = { tier: 'haiku', effort: 'low', thinking: false, maxTokens: 4000 }

/** Purpose → route. Anything not listed runs on HAIKU_FAST. */
export const ROUTES: Record<string, Route> = {
  // Writing the customer pays for.
  'resume.tailor': { tier: 'sonnet', effort: 'medium', thinking: true, maxTokens: 16000 },
  'interview.feedback': { tier: 'sonnet', effort: 'medium', thinking: true, maxTokens: 16000 },
  // A live conversation: some judgement, but it must be quick and cheap.
  // A spoken turn: the first word matters more than deliberation (thinking added ~15 s).
  'interview.turn': { tier: 'haiku', effort: 'low', thinking: false, maxTokens: 2000 },
  // Fallbacks behind the free rules: extraction and short answers.
  'apply.answers': HAIKU_FAST,
  // Reading an uploaded resume when the rules couldn't: long output, no reasoning needed.
  'resume.extract': { tier: 'haiku', effort: 'low', thinking: false, maxTokens: 12000 },
  test: { tier: 'haiku', effort: 'low', thinking: false, maxTokens: 200 },
}

export function routeFor(purpose: string): Route {
  return ROUTES[purpose] ?? HAIKU_FAST
}

export interface Usage {
  input_tokens: number
  output_tokens: number
  cache_read_input_tokens?: number | null
  cache_creation_input_tokens?: number | null
}

/** Cost of one call in USD. */
export function costUsd(tier: ModelTier, u: Usage): number {
  const m = MODELS[tier]
  const read = u.cache_read_input_tokens ?? 0
  const write = u.cache_creation_input_tokens ?? 0
  const promptTokens = u.input_tokens + read + write
  const rate = m.long && promptTokens > m.long.after ? m.long : m
  const dollars =
    (u.input_tokens * rate.input + read * rate.input * 0.1 + write * rate.input * 1.25 + u.output_tokens * rate.output) / 1_000_000
  return Math.round(dollars * 1e6) / 1e6
}

/** Which tier a model id belongs to (for logs written before routing existed). */
export function tierOf(modelId: string): ModelTier | null {
  for (const [tier, m] of Object.entries(MODELS) as [ModelTier, ModelInfo][]) if (modelId === m.id) return tier
  return null
}
