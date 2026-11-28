/**
 * The AI gateway: model routing and pricing, the Claude API request body,
 * reading its answer, and the cascade that tries free steps before paid ones.
 * Nothing here calls the API.
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { buildParams, parseResponse } from '@/lib/llm/anthropic'
import { addHit, cascade, freeShare } from '@/lib/llm/cascade'
import type { Step } from '@/lib/llm/cascade'
import { MODELS, costUsd, routeFor, tierOf } from '@/lib/llm/models'

const req = { purpose: 'apply.answers', system: 'Answer from the facts.', prompt: 'Q?', schema: { type: 'object', properties: { a: { type: 'string' } }, required: ['a'], additionalProperties: false } }

describe('routing and pricing', () => {
  test('Haiku by default; Sonnet only for tailoring and debriefs', () => {
    assert.equal(routeFor('apply.answers').tier, 'haiku')
    assert.equal(routeFor('something.new').tier, 'haiku')
    assert.equal(routeFor('interview.turn').tier, 'haiku')
    assert.equal(routeFor('resume.tailor').tier, 'sonnet')
    assert.equal(routeFor('interview.feedback').tier, 'sonnet')
    assert.equal(routeFor('apply.answers').thinking, false)
  })

  test('cost per call follows the price list', () => {
    // Haiku: $0.10 in, $0.50 out per million → 10K in + 10K out = $0.006
    assert.equal(costUsd('haiku', { input_tokens: 10_000, output_tokens: 10_000 }), 0.006)
    // Sonnet: $2 + $10 per million → 10K in, 1K out = $0.03
    assert.equal(costUsd('sonnet', { input_tokens: 10_000, output_tokens: 1_000 }), 0.03)
    // cache reads cost a tenth, writes 1.25x
    assert.equal(costUsd('sonnet', { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 1_000_000 }), 0.2)
    assert.equal(costUsd('sonnet', { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 1_000_000 }), 2.5)
  })

  test('Haiku prompts over 100K tokens use the long-prompt rates', () => {
    assert.equal(costUsd('haiku', { input_tokens: 200_000, output_tokens: 0 }), 0.1)
    assert.equal(costUsd('haiku', { input_tokens: 100_000, output_tokens: 0 }), 0.01)
  })

  test('model ids map back to tiers', () => {
    assert.equal(tierOf(MODELS.haiku.id), 'haiku')
    assert.equal(tierOf('claude-unknown'), null)
  })
})

describe('the Claude API request', () => {
  test('caches the system prompt and constrains the answer to the schema', () => {
    const p = buildParams(req, routeFor('apply.answers')) as unknown as Record<string, any>
    assert.equal(p.model, 'claude-haiku-5-5')
    assert.deepEqual(p.system[0].cache_control, { type: 'ephemeral' })
    assert.equal(p.output_config.format.type, 'json_schema')
    assert.deepEqual(p.output_config.format.schema, req.schema)
    assert.equal(p.output_config.effort, 'low')
    assert.deepEqual(p.thinking, { type: 'disabled' })
    assert.deepEqual(p.messages, [{ role: 'user', content: 'Q?' }])
  })

  test('Sonnet routes keep adaptive thinking (Sonnet 5.5 rejects disabled)', () => {
    const p = buildParams({ ...req, purpose: 'resume.tailor' }, routeFor('resume.tailor')) as unknown as Record<string, any>
    assert.equal(p.model, 'claude-sonnet-5-5')
    assert.deepEqual(p.thinking, { type: 'adaptive' })
  })

  test('without structured output the schema moves into the instructions', () => {
    const p = buildParams(req, routeFor('apply.answers'), false) as unknown as Record<string, any>
    assert.equal(p.output_config.format, undefined)
    assert.match(p.system[0].text, /JSON schema/)
  })

  test('reads JSON from the answer, fenced or not', () => {
    const text = (t: string) => ({ stop_reason: 'end_turn' as const, content: [{ type: 'text' as const, text: t, citations: null }] })
    assert.deepEqual(parseResponse(text('{"a":"x"}') as never), { a: 'x' })
    assert.deepEqual(parseResponse(text('Here:\n```json\n{"a":1}\n```') as never), { a: 1 })
    assert.throws(() => parseResponse(text('no json') as never), /not valid JSON/)
  })

  test('a refusal or a cut-off answer is an error, not data', () => {
    assert.throws(() => parseResponse({ stop_reason: 'refusal', content: [] } as never), /declined/)
    assert.throws(() => parseResponse({ stop_reason: 'max_tokens', content: [] } as never), /cut off/)
  })
})

describe('the cascade', () => {
  const step = <T>(name: string, tier: Step<T>['tier'], out: { value: T; confidence: number } | null | Error): Step<T> => ({
    name,
    tier,
    run: () => {
      if (out instanceof Error) throw out
      return out
    },
  })

  test('the first confident free step wins and AI never runs', async () => {
    let aiRan = false
    const hits: string[] = []
    const r = await cascade('t', [
      step('cache', 'cache', null),
      step('rules', 'rules', { value: 'free', confidence: 1 }),
      { name: 'haiku', tier: 'haiku', run: () => { aiRan = true; return { value: 'paid', confidence: 1 } } },
    ], { record: (_t, tier) => { hits.push(tier) } })
    assert.equal(r?.value, 'free')
    assert.equal(r?.tier, 'rules')
    assert.equal(aiRan, false)
    assert.deepEqual(hits, ['rules'])
  })

  test('falls through to AI, and an AI answer is learned as a rule', async () => {
    const learned: string[] = []
    const r = await cascade<string>('t', [
      step('rules', 'rules', { value: 'guess', confidence: 0.4 }),
      step('broken', 'shared', new Error('db down')),
      step('haiku', 'haiku', { value: 'ai', confidence: 0.9 }),
    ], { record: null, learn: (v) => { learned.push(v) } })
    assert.equal(r?.value, 'ai')
    assert.deepEqual(learned, ['ai'])
  })

  test('a free answer is never "learned" again', async () => {
    const learned: string[] = []
    await cascade('t', [step('rules', 'rules', { value: 'x', confidence: 1 })], { record: null, learn: (v) => { learned.push(v) } })
    assert.deepEqual(learned, [])
  })

  test('when nothing is confident, the best answer comes back flagged', async () => {
    const r = await cascade('t', [
      step('a', 'rules', { value: 'weak', confidence: 0.3 }),
      step('b', 'shared', { value: 'better', confidence: 0.6 }),
    ], { record: null })
    assert.equal(r?.value, 'better')
    assert.equal(r?.lowConfidence, true)
    assert.equal(await cascade('t', [step('a', 'rules', null)], { record: null }), null)
  })

  test('hit counts keep 30 days and report the free share', () => {
    let s = {}
    for (let d = 1; d <= 35; d++) s = addHit(s, `2026-10-${String(d).padStart(2, '0')}`, 'jd', 'rules')
    assert.equal(Object.keys(s).length, 30)
    s = addHit(s, '2026-11-29', 'jd', 'haiku')
    s = addHit(s, '2026-11-29', 'jd', 'none')
    const f = freeShare(s)
    assert.equal(f.ai, 1)
    assert.ok(f.share > 0.9 && f.share < 1)
  })
})
