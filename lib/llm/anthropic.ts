/**
 * The Claude API provider (server only). One JSON-producing call per request:
 * the system prompt is cached, the answer is constrained to the task's JSON
 * schema (structured outputs), and the model, effort and thinking come from the
 * task's route (lib/llm/models.ts).
 *
 * The API key comes from the ANTHROPIC_API_KEY environment variable only. It is
 * never stored in settings or sent to the browser.
 */
import Anthropic from '@anthropic-ai/sdk'

import { LlmError } from './errors'
import type { LlmRequest } from './errors'
import { MODELS, costUsd } from './models'
import type { Route, Usage } from './models'

export const apiKeyConfigured = (): boolean => Boolean(process.env.ANTHROPIC_API_KEY?.trim())

let client: Anthropic | null = null
function getClient(): Anthropic {
  if (!apiKeyConfigured()) throw new LlmError('not_logged_in', 'ANTHROPIC_API_KEY is not set on the server.')
  // The SDK retries 429/5xx and connection errors twice with backoff.
  client ??= new Anthropic({ maxRetries: 2 })
  return client
}

/**
 * The request body for one call. `structured: false` drops the schema
 * constraint and asks for JSON in plain text instead (used when the API
 * rejects a schema keyword).
 */
export function buildParams(req: LlmRequest, route: Route, structured = true): Anthropic.MessageCreateParamsNonStreaming {
  const system = structured
    ? req.system
    : `${req.system}\n\nReply with one JSON object only, no prose and no code fence, matching this JSON schema:\n${JSON.stringify(req.schema)}`
  return {
    model: MODELS[route.tier].id,
    max_tokens: route.maxTokens,
    // The system prompt is the same for every call of a task, so it caches.
    system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: req.prompt }],
    output_config: {
      effort: route.effort,
      ...(structured ? { format: { type: 'json_schema', schema: req.schema as Record<string, unknown> } } : {}),
    },
    // Haiku: thinking off for extraction (saves output tokens). Sonnet 5.5 rejects
    // `disabled`, so routes that keep thinking on just leave it adaptive.
    ...(route.thinking ? { thinking: { type: 'adaptive' } } : { thinking: { type: 'disabled' } }),
  } as Anthropic.MessageCreateParamsNonStreaming
}

/** The JSON in a response's text blocks. */
export function parseResponse(msg: Pick<Anthropic.Message, 'content' | 'stop_reason'>): unknown {
  if (msg.stop_reason === 'refusal') throw new LlmError('failed', 'Claude declined this request.')
  if (msg.stop_reason === 'max_tokens') throw new LlmError('invalid', 'The answer was cut off before it finished.')
  const text = msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim()
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text)
  const body = fenced ? fenced[1] : text.slice(Math.max(0, text.indexOf('{')))
  try {
    return JSON.parse(body)
  } catch {
    throw new LlmError('invalid', 'The answer was not valid JSON.')
  }
}

function toLlmError(e: unknown): LlmError {
  if (e instanceof LlmError) return e
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
    return new LlmError('not_logged_in', 'The Claude API key was rejected. Check ANTHROPIC_API_KEY.')
  }
  if (e instanceof Anthropic.RateLimitError) return new LlmError('limit', 'The Claude API rate limit was hit. Try again in a minute.')
  if (e instanceof Anthropic.APIConnectionTimeoutError) return new LlmError('timeout', 'Claude didn’t answer in time.')
  if (e instanceof Anthropic.APIError) return new LlmError('failed', `Claude API error ${e.status ?? ''}: ${e.message}`.trim())
  return new LlmError('failed', (e as Error)?.message ?? 'AI call failed')
}

/** A 400 caused by a JSON-schema keyword the structured-output validator doesn't accept. */
const isSchemaRejection = (e: unknown): boolean =>
  e instanceof Anthropic.BadRequestError && /schema|output_config|format/i.test(e.message)

/**
 * Stream plain text (no JSON schema), for replies that are spoken as they
 * arrive. Yields text deltas; returns the text with its usage and cost.
 */
export async function* streamAnthropicText(req: LlmRequest & { image?: { type: string; data: string } }, route: Route, timeoutMs: number): AsyncGenerator<string, { text: string; model: string; usage: Usage; costUsd: number }> {
  const c = getClient()
  const params = buildParams(req, route, false)
  // Plain text out: drop the JSON instructions buildParams adds for unstructured calls.
  params.system = [{ type: 'text', text: req.system, cache_control: { type: 'ephemeral' } }]
  if (req.image) {
    params.messages = [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: req.image.type as 'image/jpeg', data: req.image.data } },
        { type: 'text', text: req.prompt },
      ],
    }]
  }
  let text = ''
  const stream = c.messages.stream(params, { timeout: timeoutMs })
  let finished = false
  try {
    for await (const ev of stream) {
      if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') {
        text += ev.delta.text
        yield ev.delta.text
      }
    }
    finished = true
    const msg = await stream.finalMessage()
    if (msg.stop_reason === 'refusal') throw new LlmError('failed', 'Claude declined this request.')
    const usage: Usage = {
      input_tokens: msg.usage.input_tokens,
      output_tokens: msg.usage.output_tokens,
      cache_read_input_tokens: msg.usage.cache_read_input_tokens ?? 0,
      cache_creation_input_tokens: msg.usage.cache_creation_input_tokens ?? 0,
    }
    return { text, model: msg.model, usage, costUsd: costUsd(route.tier, usage) }
  } catch (e) {
    throw toLlmError(e)
  } finally {
    // The caller stopped reading (the browser left): stop the generation too.
    if (!finished) stream.abort()
  }
}

export interface ApiResult {
  data: unknown
  model: string
  usage: Usage
  costUsd: number
}

export async function runAnthropic(req: LlmRequest, route: Route, timeoutMs: number): Promise<ApiResult> {
  const c = getClient()
  let msg: Anthropic.Message
  try {
    msg = await c.messages.create(buildParams(req, route), { timeout: timeoutMs })
  } catch (e) {
    if (!isSchemaRejection(e)) throw toLlmError(e)
    try {
      msg = await c.messages.create(buildParams(req, route, false), { timeout: timeoutMs })
    } catch (e2) {
      throw toLlmError(e2)
    }
  }
  const usage: Usage = {
    input_tokens: msg.usage.input_tokens,
    output_tokens: msg.usage.output_tokens,
    cache_read_input_tokens: msg.usage.cache_read_input_tokens ?? 0,
    cache_creation_input_tokens: msg.usage.cache_creation_input_tokens ?? 0,
  }
  const cost = costUsd(route.tier, usage)
  try {
    return { data: parseResponse(msg), model: msg.model, usage, costUsd: cost }
  } catch (e) {
    // Paid-for but unusable: keep the cost so the budget still counts it.
    const err = e as LlmError
    ;(err as LlmError & { costUsd?: number }).costUsd = cost
    throw err
  }
}
