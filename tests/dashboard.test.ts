/**
 * The Overview's judgement calls: what's most at risk comes first, and what
 * "Spotted for you" says (and doesn't) from your own data.
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { greeting, spotted, triage } from '@/lib/dashboard'
import type { SpotInput } from '@/lib/dashboard'

const NOW = Date.parse('2026-11-30T09:00:00Z')
const daysAgo = (n: number) => new Date(NOW - n * 86_400_000).toISOString()

const app = (id: number, status: string, updated: number, extra: Partial<SpotInput['sessions'][number]> = {}) => ({
  id, job_id: id * 10, status, stage: null, updated_at: daysAgo(updated), submitted_at: null, company_name: `Co${id}`, job_title: `Role ${id}`, ...extra,
})
const job = (id: number, score: number, posted: number, missing: string[] = [], session: number | null = null) => ({
  id, title: `Job ${id}`, company_name: `Co${id}`, match_score: score, posted_at: daysAgo(posted), first_seen_at: daysAgo(posted), session_id: session,
  match_breakdown: { skills_missing: missing },
})

describe('needs you, most at risk first', () => {
  test('risk beats recency, and the longest-waiting comes first within a level', () => {
    const order = triage([
      app(1, 'reviewing', 0),
      app(2, 'blocked', 1),
      app(3, 'unconfirmed', 0),
      app(4, 'blocked', 9),
      app(5, 'submitted', 30),
      app(6, 'needs_input', 2),
    ]).map((x) => x.id)
    assert.deepEqual(order, [3, 4, 2, 6, 1])
  })
})

describe('spotted for you', () => {
  const base: SpotInput = { sessions: [], top: [], perDay: Array(30).fill(1), companies: 3 }

  test('nothing to say when everything is moving', () => {
    assert.deepEqual(spotted(base, NOW), [])
  })

  test('an interview stage comes first and links to practice for that job', () => {
    const out = spotted({ ...base, sessions: [app(7, 'submitted', 1, { stage: 'interview' }), app(8, 'needs_input', 6)] }, NOW)
    assert.equal(out[0].id, 'interview')
    assert.equal(out[0].to, '/interviews?job=70')
    assert.equal(out[1].id, 'stalled')
    assert.match(out[1].text, /Co8 hasn’t moved in 6 days/)
  })

  test('strong matches going stale, but not ones you already started', () => {
    const out = spotted({ ...base, top: [job(1, 88, 20), job(2, 90, 30, [], 5), job(3, 70, 30), job(4, 85, 3)] }, NOW)
    const ageing = out.find((x) => x.id === 'ageing')!
    assert.match(ageing.text, /Job 1 at Co1 scores 88 and was posted 20 days ago/)
    assert.equal(ageing.to, '/jobs/1')
  })

  test('a skill only counts as a gap when many of the best matches ask for it', () => {
    const many = Array.from({ length: 9 }, (_, i) => job(i + 1, 70, 1, i < 4 ? ['Kubernetes', 'Go'] : i < 5 ? ['Go'] : []))
    const gap = spotted({ ...base, top: many }, NOW).find((x) => x.id === 'gap')!
    assert.match(gap.text, /^Go comes up in 5 of your 9 best matches/)
    const few = Array.from({ length: 9 }, (_, i) => job(i + 1, 70, 1, i < 2 ? ['Rust'] : []))
    assert.equal(spotted({ ...base, top: few }, NOW).find((x) => x.id === 'gap'), undefined)
  })

  test('silent applications and a quiet feed; never more than four notes', () => {
    const sessions = [
      app(1, 'submitted', 30, { submitted_at: daysAgo(30) }),
      app(2, 'submitted', 25, { submitted_at: daysAgo(25), stage: 'applied' }),
      app(3, 'submitted', 25, { submitted_at: daysAgo(25), stage: 'screening' }),
    ]
    const out = spotted({ ...base, sessions, perDay: [...Array(27).fill(2), 0, 0, 0] }, NOW)
    assert.match(out.find((x) => x.id === 'silent')!.text, /^2 applications sent over three weeks ago haven’t heard back/)
    assert.ok(out.some((x) => x.id === 'quiet'))
    const busy = spotted({
      sessions: [app(1, 'submitted', 1, { stage: 'interview' }), app(2, 'blocked', 9), app(3, 'submitted', 40, { submitted_at: daysAgo(40) })],
      top: [job(1, 90, 30), ...Array.from({ length: 5 }, (_, i) => job(i + 2, 70, 1, ['Go']))],
      perDay: [0, 0, 0],
      companies: 2,
    }, NOW)
    assert.equal(busy.length, 4)
  })

  test('greeting by the hour', () => {
    assert.deepEqual([3, 8, 13, 19].map(greeting), ['Good evening', 'Good morning', 'Good afternoon', 'Good evening'])
  })
})
