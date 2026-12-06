/**
 * The interview lifecycle: statuses, the server's clock and deadline, the
 * history query, and the store against a throwaway database (import from the
 * old storage, one tab at a time, time's up, retries, the debrief queue,
 * housekeeping, and keeping users apart). No AI calls: every path tested here
 * stops before one.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, beforeEach, describe, test } from 'node:test'

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'autoapply-ivlife-'))
process.env.AUTO_APPLY_DATA_DIR = tmpDir
delete process.env.DATABASE_URL
delete process.env.AUTO_APPLY_MULTI_USER

const iv = await import('../lib/interviews/index.ts')
const store = await import('../lib/interviews/store.ts')
const events = await import('../lib/interviews/events.ts')
const ig = await import('../lib/interviews/integrity.ts')
const { kvSet, kvGet, claim } = await import('../lib/tasks/queue.ts')
const { sql } = await import('../lib/server/db.ts')
const { runAs } = await import('../lib/server/tenant.ts')

after(() => {
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  } catch {
    /* EBUSY on Windows */
  }
})

const T0 = Date.parse('2026-12-02T10:00:00Z')
const at = (min: number) => new Date(T0 + min * 60_000).toISOString()
const base = (over: Partial<import('../lib/interviews/index.ts').Session> = {}) => ({
  ...iv.newSession({ kind: 'coding', topic: 'Sliding window', level: 'mid', minutes: 30, role: '', mode: 'video', style: 'balanced', useResume: false, resume: 'none', jobId: null, focus: '' }, 'x1', at(0)),
  ...over,
})
const NONE = { kind: 'behavioral', topic: 'Surprise me', level: 'mid', minutes: 20, role: '', mode: 'chat', style: 'balanced', useResume: false, resume: 'none', jobId: null, focus: '' } as const

describe('statuses and moves', () => {
  test('old sessions get a status worked out from what they hold', () => {
    assert.equal(iv.statusOf(base({ status: undefined })), 'ready')
    assert.equal(iv.statusOf(base({ status: undefined, messages: [{ role: 'interviewer', text: 'Hi', at: at(0) }] })), 'live')
    assert.equal(iv.statusOf(base({ status: undefined, done: true })), 'ended')
    assert.equal(iv.statusOf(base({ status: undefined, feedback: { verdict: 'hire', summary: 's', scores: [], strengths: [], improvements: [], ideal: '', practise: [] } })), 'completed')
  })

  test('only the allowed moves', () => {
    assert.ok(iv.canMove('ready', 'live'))
    assert.ok(iv.canMove('live', 'expired'))
    assert.ok(iv.canMove('failed', 'scoring'))
    assert.ok(!iv.canMove('completed', 'live'))
    assert.ok(!iv.canMove('ended', 'live'))
    assert.ok(!iv.canMove('abandoned', 'ready'))
  })
})

describe('the clock', () => {
  const live = base({ status: 'live', startedAt: at(0) })

  test('running, then the closing turn, then over after the grace period', () => {
    assert.equal(iv.timeState(live, T0 + 29 * 60_000), 'running')
    assert.equal(iv.timeState(live, T0 + 30 * 60_000), 'closing')
    assert.equal(iv.timeState(live, T0 + 31.9 * 60_000), 'closing')
    assert.equal(iv.timeState(live, T0 + 32 * 60_000), 'over')
    assert.equal(iv.timeState(base({ status: 'ready' }), T0 + 99 * 60_000), 'running', 'not started: no clock yet')
  })

  test('the closing instruction reaches the interviewer when time is up', () => {
    const s = base({ status: 'live', messages: [{ role: 'interviewer', text: 'Q', at: at(1) }, { role: 'candidate', text: 'A', at: at(2) }] })
    assert.match(iv.nextTurnPrompt(s, new Date(T0), true), /time is up/i)
    assert.match(iv.interviewerPrompt(s, new Date(T0), true), /<done>true<\/done>/)
    assert.doesNotMatch(iv.nextTurnPrompt(s, new Date(T0)), /time is up/i)
  })

  test('housekeeping: expire the abandoned live ones, abandon old set-ups, leave the rest', () => {
    const answered = [{ role: 'interviewer' as const, text: 'Q', at: at(1) }, { role: 'candidate' as const, text: 'A', at: at(5) }]
    const s = base({ status: 'live', startedAt: at(0), lastSeenAt: at(5), messages: answered })
    assert.equal(iv.sweepTo(s, T0 + 40 * 60_000), null, 'deadline + 10 min: still waiting')
    assert.deepEqual(iv.sweepTo(s, T0 + 61 * 60_000), { status: 'expired', reason: 'time_up' })
    assert.deepEqual(iv.sweepTo(base({ status: 'live', startedAt: at(0), lastSeenAt: at(1), messages: [answered[0]] }), T0 + 61 * 60_000), { status: 'abandoned', reason: 'abandoned' })
    assert.deepEqual(iv.sweepTo(base({ status: 'ready', createdAt: at(0) }), T0 + 25 * 3600_000), { status: 'abandoned', reason: 'abandoned' })
    assert.equal(iv.sweepTo(base({ status: 'completed' }), T0 + 99 * 3600_000), null)
  })
})

describe('setting up', () => {
  test('resume choices are checked; a resume round always has one', () => {
    const p = (b: Record<string, unknown>) => iv.parseNewSession({ kind: 'coding', ...b }) as { resume: string; useResume: boolean }
    assert.equal(p({}).resume, 'default')
    assert.equal(p({ useResume: false }).resume, 'none')
    assert.equal(p({ resume: 'pdf:0123456789abcdef' }).resume, 'pdf:0123456789abcdef')
    assert.equal(p({ resume: 'upload:deadbeefdeadbeef' }).resume, 'upload:deadbeefdeadbeef')
    assert.equal(p({ resume: '../../etc/passwd' }).resume, 'default')
    assert.equal(p({ resume: 'upload:NOT-HEX' }).resume, 'default')
    assert.equal((iv.parseNewSession({ kind: 'resume', resume: 'none' }) as { resume: string }).resume, 'default')
    assert.equal((iv.parseNewSession({ kind: 'coding', minutes: 60 }) as { minutes: number }).minutes, 60)
    assert.equal((iv.parseNewSession({ kind: 'coding', minutes: 25 }) as { minutes: number }).minutes, 45)
  })

  test('the daily count only counts interviews actually started', () => {
    const now = new Date(2026, 11, 2, 15)
    const today = new Date(2026, 11, 2, 9).toISOString()
    assert.equal(iv.startedToday([{ startedAt: today, status: 'ready' }, { startedAt: today, status: 'live' }, { startedAt: today, status: 'abandoned' }, { startedAt: today, status: 'completed' }], now), 2)
  })

  test('the history query is read safely from the address', () => {
    const q = iv.parseHistoryQuery(new URLSearchParams('page=3&size=20&kind=hr&status=expired&from=2026-11-01&to=2026-11-30&q=  stripe   backend &sort=score'), Object.keys(iv.KINDS))
    assert.deepEqual(q, { page: 3, size: 20, kind: 'hr', status: 'expired', from: '2026-11-01', to: '2026-11-30', q: 'stripe backend', sort: 'score' })
    const bad = iv.parseHistoryQuery(new URLSearchParams('page=-2&size=7&kind=__proto__&status=done&from=yesterday&sort=drop'), Object.keys(iv.KINDS))
    assert.deepEqual(bad, { page: 1, size: 10, kind: null, status: null, from: null, to: null, q: '', sort: 'newest' })
  })
})

/** Only one interview runs at a time: end whatever an earlier test left running. */
const endLeftovers = () => sql.run("UPDATE interview_sessions SET status = 'ended' WHERE status = 'live'")

describe('the store', () => {
  beforeEach(endLeftovers)
  test('imports the old one-list storage once, keeping more than 30', async () => {
    const old = Array.from({ length: 35 }, (_, i) => ({ ...base(), id: `old-${i}`, startedAt: at(-i * 60), createdAt: undefined, status: undefined, done: true, endedAt: at(-i * 60 + 20) }))
    await kvSet('interviews.sessions', old)
    const page1 = await store.listHistory(iv.parseHistoryQuery(new URLSearchParams('size=10'), Object.keys(iv.KINDS)))
    assert.equal(page1.total, 35)
    assert.equal(page1.items.length, 10)
    assert.equal(page1.items[0].id, 'old-0', 'newest first')
    assert.equal(page1.items[0].status, 'ended')
    const page4 = await store.listHistory(iv.parseHistoryQuery(new URLSearchParams('size=10&page=4'), Object.keys(iv.KINDS)))
    assert.equal(page4.items.length, 5)
    assert.ok((await kvGet('interviews.imported_v1'))?.value)
    await sql.run("DELETE FROM interview_sessions WHERE id LIKE 'old-%'")
  })

  test('filters, search and sort run on the server', async () => {
    const a = await store.createSession({ ...NONE, kind: 'hr', topic: 'Tell me about yourself' })
    const b = await store.createSession({ ...NONE })
    const q = (s: string) => store.listHistory(iv.parseHistoryQuery(new URLSearchParams(s), Object.keys(iv.KINDS)))
    assert.deepEqual((await q('kind=hr')).items.map((x) => x.id), [a.id])
    assert.deepEqual((await q('q=yourself')).items.map((x) => x.id), [a.id])
    assert.deepEqual((await q('q=behav')).items.map((x) => x.id), [b.id], 'round names match by label')
    assert.equal((await q('status=ready')).total, 2)
    assert.equal((await q('status=completed')).total, 0)
    assert.equal((await q('from=2000-01-01&to=2000-01-02')).total, 0)
  })

  test('one tab holds the interview; another must take it over', async () => {
    const s = await store.createSession({ ...NONE })
    const begun = await store.beginSession(s.id, 'tab-a')
    assert.equal(begun.status, 'live')
    assert.equal(begun.lease, 'tab-a')
    await assert.rejects(store.beginSession(s.id, 'tab-b'), (e: Error & { code?: string }) => e.code === 'other_tab')
    await assert.rejects(store.heartbeat(s.id, 'tab-b'), (e: Error & { code?: string }) => e.code === 'other_tab')
    const moved = await store.beginSession(s.id, 'tab-b', true)
    assert.equal(moved.lease, 'tab-b')
    await assert.rejects(store.heartbeat(s.id, 'tab-a'), (e: Error & { code?: string }) => e.code === 'other_tab')
    // The same tab after a refresh is welcome.
    assert.equal((await store.beginSession(s.id, 'tab-b')).lease, 'tab-b')
  })

  test('answers need a started interview, and none are taken after time runs out', async () => {
    const s = await store.createSession({ ...NONE })
    const gen = store.streamTurn(s.id, { text: 'hello', hint: false }, { tab: 't', turnId: 'a1' })
    await assert.rejects(gen.next(), (e: Error & { code?: string }) => e.code === 'not_started')

    await store.beginSession(s.id, 't')
    // Pretend the interview started 40 minutes ago (past a 20-minute deadline + grace).
    await sql.run('UPDATE interview_sessions SET data = ? WHERE id = ?', [
      JSON.stringify({ ...(await store.getSession(s.id)), startedAt: new Date(Date.now() - 40 * 60_000).toISOString(), messages: [{ role: 'interviewer', text: 'Q', at: new Date().toISOString() }] }),
      s.id,
    ])
    const late = store.streamTurn(s.id, { text: 'my answer', hint: false }, { tab: 't', turnId: 'a2' })
    await assert.rejects(late.next(), (e: Error & { code?: string }) => e.code === 'time_up')
    const after = await store.getSession(s.id)
    assert.equal(after.status, 'ended')
    assert.equal(after.endReason, 'time_up')
  })

  test('a retried answer returns the saved reply instead of answering twice', async () => {
    const s = await store.createSession({ ...NONE })
    await store.beginSession(s.id, 't')
    const cur = await store.getSession(s.id)
    await sql.run('UPDATE interview_sessions SET data = ? WHERE id = ?', [
      JSON.stringify({ ...cur, lastTurn: 'turn-9', messages: [{ role: 'interviewer', text: 'Q', at: new Date().toISOString() }, { role: 'candidate', text: 'A', at: new Date().toISOString() }, { role: 'interviewer', text: 'Q2', at: new Date().toISOString() }] }),
      s.id,
    ])
    const r = await store.streamTurn(s.id, { text: 'A', hint: false }, { tab: 't', turnId: 'turn-9' }).next()
    assert.equal(r.done, true)
    assert.equal((r.value as { messages: unknown[] }).messages.length, 3)
  })

  test('the debrief is queued once, and needs an answer', async () => {
    const empty = await store.createSession({ ...NONE })
    await store.beginSession(empty.id, 't')
    await assert.rejects(store.requestDebrief(empty.id, 't'), (e: Error & { code?: string }) => e.code === 'no_answers')
    await endLeftovers()

    const s = await store.createSession({ ...NONE })
    await store.beginSession(s.id, 't')
    const cur = await store.getSession(s.id)
    await sql.run('UPDATE interview_sessions SET data = ? WHERE id = ?', [
      JSON.stringify({ ...cur, messages: [{ role: 'interviewer', text: 'Q', at: new Date().toISOString() }, { role: 'candidate', text: 'A real answer', at: new Date().toISOString() }] }),
      s.id,
    ])
    const one = await store.requestDebrief(s.id, 't')
    assert.equal(one.status, 'scoring')
    assert.equal(one.endReason, 'user_ended')
    const two = await store.requestDebrief(s.id, 't')
    assert.equal(two.status, 'scoring')
    const tasks = await sql.all("SELECT * FROM tasks WHERE type = 'interview.debrief' AND status = 'queued'")
    assert.equal(tasks.length, 1, 'asking twice queues it once')
    const t = await claim('llm', 'test')
    assert.equal(t?.type, 'interview.debrief')
  })

  test('housekeeping expires and abandons across users, and users never see each other’s', async () => {
    const mine = await store.createSession({ ...NONE })
    const theirs = await runAs(2, () => store.createSession({ ...NONE }))
    await assert.rejects(store.getSession(theirs.id), (e: Error & { code?: string }) => e.code === 'not_found')
    await runAs(2, async () => assert.equal((await store.getSession(theirs.id)).id, theirs.id))

    await sql.run("UPDATE interview_sessions SET created_at = ? WHERE id IN (?, ?)", [new Date(Date.now() - 30 * 3600_000).toISOString(), mine.id, theirs.id])
    const old = await store.getSession(mine.id)
    await sql.run('UPDATE interview_sessions SET data = ? WHERE id = ?', [JSON.stringify({ ...old, createdAt: new Date(Date.now() - 30 * 3600_000).toISOString() }), mine.id])
    await runAs(2, async () => {
      const t = await store.getSession(theirs.id)
      await sql.run('UPDATE interview_sessions SET data = ? WHERE id = ?', [JSON.stringify({ ...t, createdAt: new Date(Date.now() - 30 * 3600_000).toISOString() }), theirs.id])
    })
    const n = await store.sweepInterviews()
    assert.ok(n >= 2)
    assert.equal((await store.getSession(mine.id)).status, 'abandoned')
    await runAs(2, async () => assert.equal((await store.getSession(theirs.id)).status, 'abandoned'))
  })
})

describe('pausing and the stuck debrief', () => {
  beforeEach(endLeftovers)
  test('a debrief scoring for over 5 minutes counts as stuck', () => {
    const s = base({ status: 'scoring', scoringAt: at(0) })
    assert.equal(iv.scoringStuck(s, T0 + 4 * 60_000), false)
    assert.equal(iv.scoringStuck(s, T0 + 6 * 60_000), true)
    assert.equal(iv.scoringStuck(base({ status: 'completed', scoringAt: at(0) }), T0 + 60 * 60_000), false)
  })

  test('there is no pausing, and time away from the room counts (and is recorded)', async () => {
    const s = await store.createSession({ ...NONE })
    const begun = await store.beginSession(s.id, 't')
    assert.equal('pauseSession' in store, false)
    // Away for 10 minutes after answering: rejoining keeps the original start.
    await sql.run('UPDATE interview_sessions SET data = ? WHERE id = ?', [
      JSON.stringify({
        ...begun, lastSeenAt: new Date(Date.now() - 10 * 60_000).toISOString(),
        messages: [{ role: 'interviewer', text: 'Q', at: new Date(Date.now() - 11 * 60_000).toISOString() }, { role: 'candidate', text: 'A', at: new Date(Date.now() - 10 * 60_000).toISOString() }],
      }),
      s.id,
    ])
    const back = await store.beginSession(s.id, 't')
    assert.equal(back.startedAt, begun.startedAt, 'the clock did not move')
    const left = (await events.eventsOf(s.id)).find((e) => e.type === 'session.left_room')
    assert.ok(left, 'leaving the room is in the log')
    assert.ok(Math.abs((left!.ms ?? 0) - 10 * 60_000) < 5000)
    assert.equal(left!.source, 'server')
  })

  test('the room stopping its monitoring is noticed once, from the heartbeat', async () => {
    const s = await store.createSession({ ...NONE })
    await store.beginSession(s.id, 't')
    await store.heartbeat(s.id, 't', { sent: 3 })
    await store.heartbeat(s.id, 't', null)
    assert.equal((await events.eventsOf(s.id)).filter((e) => e.type === 'session.telemetry_stopped').length, 0, 'one quiet beat is forgiven')
    await store.heartbeat(s.id, 't', null)
    await store.heartbeat(s.id, 't', null)
    const quiet = (await events.eventsOf(s.id)).filter((e) => e.type === 'session.telemetry_stopped')
    assert.equal(quiet.length, 1)
    assert.equal(quiet[0].severity, 'critical')
  })

  test('a long silence between heartbeats is recorded as a gap', async () => {
    const s = await store.createSession({ ...NONE })
    const begun = await store.beginSession(s.id, 't')
    await sql.run('UPDATE interview_sessions SET data = ? WHERE id = ?', [JSON.stringify({ ...begun, lastSeenAt: new Date(Date.now() - 90_000).toISOString() }), s.id])
    await store.heartbeat(s.id, 't', { sent: 0 })
    const gap = (await events.eventsOf(s.id)).find((e) => e.type === 'network.heartbeat_gap')
    assert.ok(gap && (gap.ms ?? 0) >= 89_000)
  })

  test('a stuck debrief turns into failed, ready to try again', async () => {
    const s = await store.createSession({ ...NONE })
    await store.beginSession(s.id, 't')
    const cur = await store.getSession(s.id)
    await sql.run('UPDATE interview_sessions SET data = ? WHERE id = ?', [
      JSON.stringify({ ...cur, messages: [{ role: 'interviewer', text: 'Q', at: new Date().toISOString() }, { role: 'candidate', text: 'A real answer', at: new Date().toISOString() }] }),
      s.id,
    ])
    const scoring = await store.requestDebrief(s.id, 't')
    assert.ok(scoring.scoringAt)
    assert.equal((await store.expireStuckScoring(scoring)).status, 'scoring', 'not yet')
    const old = { ...(await store.getSession(s.id)), scoringAt: new Date(Date.now() - 6 * 60_000).toISOString() }
    await sql.run('UPDATE interview_sessions SET data = ? WHERE id = ?', [JSON.stringify(old), s.id])
    const failed = await store.expireStuckScoring(await store.getSession(s.id))
    assert.equal(failed.status, 'failed')
    assert.match(failed.error!, /took too long/)
    assert.equal((await store.requestDebrief(s.id, 't')).status, 'scoring', 'and it can be tried again')
  })

  test('today’s allowance is unlimited on one machine', async () => {
    assert.deepEqual(await store.dailyAllowance(), { limit: 0, used: 0 })
  })
})

describe('one interview at a time', () => {
  beforeEach(endLeftovers)
  const code = (c: string) => (e: Error & { code?: string }) => e.code === c

  test('while one is in progress, another can be neither set up nor started', async () => {
    const waiting = await store.createSession({ ...NONE })
    const a = await store.createSession({ ...NONE })
    await store.beginSession(a.id, 't')
    await assert.rejects(store.createSession({ ...NONE }), code('in_progress'))
    await assert.rejects(store.beginSession(waiting.id, 't'), code('in_progress'))
    assert.equal((await store.activeInterview())?.id, a.id)
    assert.equal(await store.activeInterview(a.id), null, 'it never blocks itself (rejoining)')
    // Ending it (from anywhere) frees the way; its answers stay for the debrief.
    const ended = await store.endSession(a.id)
    assert.equal(ended.status, 'ended')
    assert.equal(ended.endReason, 'user_ended')
    assert.equal((await store.beginSession(waiting.id, 't')).status, 'live')
  })

  test('one whose time has run out no longer blocks', async () => {
    const a = await store.createSession({ ...NONE })
    await store.beginSession(a.id, 't')
    const cur = await store.getSession(a.id)
    await sql.run('UPDATE interview_sessions SET data = ? WHERE id = ?', [
      JSON.stringify({ ...cur, startedAt: new Date(Date.now() - 40 * 60_000).toISOString(), lastSeenAt: new Date(Date.now() - 30 * 60_000).toISOString() }),
      a.id,
    ])
    assert.equal(await store.activeInterview(), null)
    const after = await store.getSession(a.id)
    assert.equal(after.status, 'ended')
    assert.equal(after.endReason, 'time_up')
  })

  test('one you stepped away from stays in progress while its time lasts', async () => {
    const a = await store.createSession({ ...NONE })
    await store.beginSession(a.id, 't')
    const cur = await store.getSession(a.id)
    await sql.run('UPDATE interview_sessions SET data = ? WHERE id = ?', [
      JSON.stringify({ ...cur, startedAt: new Date(Date.now() - 8 * 60_000).toISOString(), lastSeenAt: new Date(Date.now() - 6 * 60_000).toISOString() }),
      a.id,
    ])
    assert.equal((await store.activeInterview())?.id, a.id)
  })

  test('ending a set-up that never started closes it as abandoned', async () => {
    const s = await store.createSession({ ...NONE })
    const r = await store.endSession(s.id)
    assert.equal(r.status, 'abandoned')
  })
})

describe('a shared screen', () => {
  test('a snapshot is checked: an image type and base64, within the size limit', () => {
    assert.deepEqual(iv.cleanScreen({ type: 'image/jpeg', data: 'QUJD' }), { type: 'image/jpeg', data: 'QUJD' })
    assert.equal(iv.cleanScreen({ type: 'text/html', data: 'QUJD' }), undefined)
    assert.equal(iv.cleanScreen({ type: 'image/png', data: '<script>' }), undefined)
    assert.equal(iv.cleanScreen({ type: 'image/png', data: 'A'.repeat(iv.MAX_SCREEN_BASE64 + 4) }), undefined)
    assert.equal(iv.cleanScreen('nope'), undefined)
  })

  test('the interviewer is told a snapshot comes with this answer, and the transcript remembers it', () => {
    const s = base({
      status: 'live',
      messages: [{ role: 'interviewer', text: 'Q', at: at(1) }, { role: 'candidate', text: 'Here is my diagram', at: at(2), screen: true }],
    })
    assert.match(iv.nextTurnPrompt(s, new Date(T0 + 3 * 60_000)), /snapshot of it is attached/)
    assert.match(iv.interviewerPrompt(s, new Date(T0 + 3 * 60_000)), /sharing their screen/)
    const plain = base({ status: 'live', messages: [{ role: 'interviewer', text: 'Q', at: at(1) }, { role: 'candidate', text: 'A', at: at(2) }] })
    assert.doesNotMatch(iv.nextTurnPrompt(plain, new Date(T0 + 3 * 60_000)), /snapshot/)
  })

  test('the board must read like a printed problem sheet', () => {
    assert.match(iv.interviewerSystem(base()), /never your working/)
  })
})

describe('the integrity log', () => {
  beforeEach(endLeftovers)
  const W = { from: T0, to: T0 + 30 * 60_000 }
  const ev = (over: Record<string, unknown> = {}) => ({ id: `e-${Math.random().toString(36).slice(2, 12)}`, type: 'browser.focus_lost', at: at(5), ms: 4000, ...over })

  test('a batch is checked event by event: known types, inside the interview, codes not text', () => {
    const out = ig.cleanEvents([
      ev(),
      ev({ type: 'made.up' }),
      ev({ type: 'session.telemetry_stopped' }), // the server's own
      ev({ at: at(-10) }), // before it started
      ev({ id: 'x' }), // id too short
      ev({ type: 'clipboard.paste_blocked', ms: undefined, details: { where: 'answer', chars: 120, text: 'my secret answer', 'Bad Key': 1 } }),
      ev({ ms: 99 * 3600_000 }),
    ], W)
    assert.equal(out.length, 3)
    assert.deepEqual(out[1].details, { where: 'answer', chars: 120 }, 'free text in details is dropped')
    assert.equal(out[2].ms, 6 * 3600_000, 'durations are capped')
    assert.equal(ig.cleanEvents('nope', W).length, 0)
    assert.equal(ig.cleanEvents(Array.from({ length: 80 }, () => ev()), W).length, ig.MAX_BATCH)
  })

  test('severity comes from the type and how long it lasted, never from the browser', () => {
    assert.equal(ig.severityOf('browser.focus_lost', 2000), 'warning')
    assert.equal(ig.severityOf('browser.focus_lost', 8000), 'suspicious')
    assert.equal(ig.severityOf('browser.focus_lost', 90_000), 'critical')
    assert.equal(ig.severityOf('camera.multiple_faces', 3000), 'suspicious')
    assert.equal(ig.severityOf('camera.multiple_faces', 12_000), 'critical')
    assert.equal(ig.severityOf('clipboard.paste_blocked'), 'suspicious')
  })

  test('stored for the tab that holds the interview, once per event id, and only while it runs', async () => {
    const s = await store.createSession({ ...NONE })
    const live = await store.beginSession(s.id, 'tab-1')
    const batch = [{ id: 'evt-aaaaaaaa', type: 'clipboard.paste_blocked', at: new Date().toISOString(), details: { where: 'answer', chars: 40 } }]
    assert.deepEqual(await events.recordBrowserEvents(live, 'tab-1', batch), { accepted: 1 })
    await events.recordBrowserEvents(live, 'tab-1', batch) // sent again after a network retry
    await assert.rejects(events.recordBrowserEvents(live, 'tab-2', batch), (e: Error & { code?: string }) => e.code === 'other_tab')
    const log = await events.eventsOf(s.id)
    assert.equal(log.filter((e) => e.id === 'evt-aaaaaaaa').length, 1, 'a re-sent batch is ignored')
    assert.equal(log[0].severity, 'suspicious')
    assert.equal(log[0].source, 'browser')
    // Other users never see it.
    await runAs(2, async () => assert.equal((await events.eventsOf(s.id)).length, 0))
    // Long after it ended, nothing more is taken.
    const ended = { ...(await store.endSession(s.id)), endedAt: new Date(Date.now() - 10 * 60_000).toISOString() }
    await assert.rejects(events.recordBrowserEvents(ended, 'tab-1', [{ ...batch[0], id: 'evt-bbbbbbbb' }]), (e: Error & { code?: string }) => e.code === 'ended')
  })

  const logged = (type: string, min: number, ms?: number) => ({
    id: `${type}-${min}`, type: type as import('../lib/interviews/integrity.ts').EventType, at: at(min), ...(ms != null ? { ms } : {}),
    category: type.split('.')[0] as import('../lib/interviews/integrity.ts').Category,
    severity: ig.severityOf(type as import('../lib/interviews/integrity.ts').EventType, ms ?? 0), source: 'browser' as const,
  })

  test('one glance or one tab switch is low risk', () => {
    assert.equal(ig.integrityOf([]).band, 'low')
    const r = ig.integrityOf([logged('browser.focus_lost', 3, 2500), logged('browser.context_menu', 9)])
    assert.equal(r.band, 'low')
    assert.ok(r.score < 20)
    assert.equal(ig.integrityOf([logged('gaze.looking_away', 4, 5000)]).score, 0, 'under the minimum, a look away counts for nothing')
  })

  test('one noisy category cannot reach high on its own', () => {
    const many = Array.from({ length: 20 }, (_, i) => logged('clipboard.paste_blocked', i))
    const r = ig.integrityOf(many)
    assert.equal(r.byCategory.clipboard, ig.CATEGORY_CAP)
    assert.equal(r.band, 'medium')
  })

  test('issues from different categories at the same moment add up faster', () => {
    const apart = ig.integrityOf([logged('clipboard.paste_blocked', 2), logged('browser.focus_lost', 20, 20_000)])
    const together = ig.integrityOf([logged('clipboard.paste_blocked', 2), logged('browser.focus_lost', 2.5, 20_000)])
    assert.ok(together.score > apart.score)
  })

  test('any critical observation means a person should look, whatever the score', () => {
    const r = ig.integrityOf([logged('camera.multiple_faces', 7, 15_000)])
    assert.equal(r.band, 'review')
    assert.equal(r.critical.length, 1)
  })

  test('the report reads the log back with its score', async () => {
    const s = await store.createSession({ ...NONE })
    await store.beginSession(s.id, 't')
    await events.addServerEvent(s.id, 'session.telemetry_stopped', new Date())
    const r = await events.integrityReport(s.id)
    assert.equal(r.events.length, 1)
    assert.equal(r.summary.band, 'review')
  })

  test('shortcut codes are names, never text', () => {
    assert.equal(ig.shortcutCode({ key: 'V', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false }), 'ctrl+v')
    assert.equal(ig.shortcutCode({ key: 'F12', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false }), 'f12')
  })
})
