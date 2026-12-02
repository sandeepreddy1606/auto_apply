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
import { after, describe, test } from 'node:test'

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'autoapply-ivlife-'))
process.env.AUTO_APPLY_DATA_DIR = tmpDir
delete process.env.DATABASE_URL
delete process.env.AUTO_APPLY_MULTI_USER

const iv = await import('../lib/interviews/index.ts')
const store = await import('../lib/interviews/store.ts')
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

  test('time away (since last seen) is not counted; a refresh keeps running', () => {
    const s = base({
      status: 'live', startedAt: at(0), lastSeenAt: at(12),
      messages: [{ role: 'interviewer', text: 'Q', at: at(1) }, { role: 'candidate', text: 'A', at: at(10) }, { role: 'interviewer', text: 'Q2', at: at(10.1) }],
    })
    assert.equal(iv.clockOnJoin(s, new Date(T0 + 12.5 * 60_000)), s.startedAt, 'back within a minute')
    const back = new Date(T0 + 90 * 60_000)
    assert.equal(back.getTime() - Date.parse(iv.clockOnJoin(s, back)), 12 * 60_000, '12 minutes used before leaving')
    assert.equal(iv.clockOnJoin(base(), back), back.toISOString(), 'first join starts now')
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

describe('the store', () => {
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
  test('a pause stops the clock, is capped, and is limited per interview', () => {
    const live = base({ status: 'live', startedAt: at(0) })
    const now = T0 + 10 * 60_000
    assert.equal(iv.timeLeftMs(live, now), 20 * 60_000)
    const paused = { ...live, pausedAt: at(10), pauses: 1 }
    assert.equal(iv.timeLeftMs(paused, now + 3 * 60_000), 20 * 60_000, 'paused 3 min: nothing used')
    assert.equal(iv.timeLeftMs(paused, now + 9 * 60_000), 16 * 60_000, 'a pause counts at most 5 minutes')
    assert.equal(Date.parse(iv.resumedStart(paused, now + 2 * 60_000)) - T0, 2 * 60_000, 'resume moves the clock by the pause')
    assert.match(iv.cannotPause(paused, now)!, /already paused/)
    assert.match(iv.cannotPause({ ...live, pauses: 2 }, now)!, /both pauses/)
    assert.match(iv.cannotPause(live, T0 + 31 * 60_000)!, /Time is up/)
    assert.equal(iv.cannotPause(live, now), null)
    assert.equal(iv.timeState(paused, T0 + 33 * 60_000), 'running', 'a paused clock is not past its deadline')
  })

  test('a debrief scoring for over 5 minutes counts as stuck', () => {
    const s = base({ status: 'scoring', scoringAt: at(0) })
    assert.equal(iv.scoringStuck(s, T0 + 4 * 60_000), false)
    assert.equal(iv.scoringStuck(s, T0 + 6 * 60_000), true)
    assert.equal(iv.scoringStuck(base({ status: 'completed', scoringAt: at(0) }), T0 + 60 * 60_000), false)
  })

  test('pause and resume on the server: answers wait, paused time is not counted', async () => {
    const s = await store.createSession({ ...NONE })
    await store.beginSession(s.id, 't')
    const p1 = await store.pauseSession(s.id, 't')
    assert.ok(p1.pausedAt)
    assert.equal(p1.pauses, 1)
    await assert.rejects(store.pauseSession(s.id, 'other'), (e: Error & { code?: string }) => e.code === 'other_tab')
    const turn = store.streamTurn(s.id, { text: 'an answer', hint: false }, { tab: 't', turnId: 'p1' })
    await assert.rejects(turn.next(), (e: Error & { code?: string }) => e.code === 'paused')
    // Paused for 3 minutes: resuming moves the clock on by 3 minutes.
    const cur = await store.getSession(s.id)
    const pausedAt = new Date(Date.now() - 3 * 60_000).toISOString()
    await sql.run('UPDATE interview_sessions SET data = ? WHERE id = ?', [JSON.stringify({ ...cur, pausedAt }), s.id])
    const r = await store.resumeSession(s.id, 't')
    assert.equal(r.pausedAt, undefined)
    assert.ok(Math.abs(Date.parse(r.startedAt) - (Date.parse(cur.startedAt) + 3 * 60_000)) < 2000)
    await store.pauseSession(s.id, 't')
    await store.resumeSession(s.id, 't')
    await assert.rejects(store.pauseSession(s.id, 't'), (e: Error & { code?: string }) => e.code === 'cannot_pause')
  })

  test('a pause ends by itself after 5 minutes (on the next heartbeat)', async () => {
    const s = await store.createSession({ ...NONE })
    await store.beginSession(s.id, 't')
    await store.pauseSession(s.id, 't')
    const cur = await store.getSession(s.id)
    await sql.run('UPDATE interview_sessions SET data = ? WHERE id = ?', [JSON.stringify({ ...cur, pausedAt: new Date(Date.now() - 6 * 60_000).toISOString() }), s.id])
    const hb = await store.heartbeat(s.id, 't')
    assert.equal(hb.pausedAt, undefined)
    assert.ok(Math.abs(Date.parse(hb.startedAt) - (Date.parse(cur.startedAt) + 5 * 60_000)) < 2000, 'only 5 minutes are given back')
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
