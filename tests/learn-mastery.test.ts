/**
 * Mastery comes from evidence (lib/learn/mastery.ts) and is stored per user
 * (lib/learn/store.ts): reading never counts, revealed solutions don't count,
 * quiz answers are graded on the server, reviews come back on a schedule, and
 * weak concepts change what's recommended.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, describe, test } from 'node:test'

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'autoapply-learn-'))
process.env.AUTO_APPLY_DATA_DIR = tmpDir
delete process.env.DATABASE_URL
delete process.env.AUTO_APPLY_MULTI_USER

const m = await import('../lib/learn/mastery.ts')
const store = await import('../lib/learn/store.ts')
const learn = await import('../lib/learn/index.ts')
const { findSourceCourse, SOURCE_COURSES } = await import('../lib/learn/source.ts')
const { seedCourses } = await import('../lib/learn/catalog.ts')
const { runAs } = await import('../lib/server/tenant.ts')

// The store reads courses from the database, as the app does.
before(async () => {
  await seedCourses(SOURCE_COURSES)
})

after(() => {
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  } catch {
    /* EBUSY on Windows */
  }
})

const course = findSourceCourse('dsa-java')!
const topic = learn.findTopic(course, 'binary-search')!.topic
type Attempt = import('../lib/learn/mastery.ts').Attempt
const at = (min: number) => new Date(Date.parse('2026-12-01T10:00:00Z') + min * 60_000).toISOString()
const solve = (itemId: string, over: Partial<Attempt> = {}): Attempt => ({
  topicId: topic.id, kind: 'problem', itemId, ok: true, hints: 0, revealed: false, concepts: ['binary-search'], difficulty: 'easy', at: at(1), ...over,
})
const allSteps = m.teachingSteps(topic)

/** What a submission sends: the program's result lines for every test (expected values, unless `wrongAt`). */
const MARK = '@@test-marker-1@@'
type P = import('../lib/learn/types.ts').Problem
const submission = (id: string, { wrongAt = -1, hints = 0, day }: { wrongAt?: number; hints?: number; day?: string } = {}) => {
  const p = topic.problems.find((x) => x.id === id) as P
  const lines = p.tests.flatMap((t, i) => [`${MARK} S ${i}`, `${MARK} R ${i} 1 ${JSON.stringify(i === wrongAt ? 'not it' : t.expect)}`])
  return { type: 'problem' as const, topic: topic.id, problem: id, marker: MARK, run: { stdout: [...lines, `${MARK} D`].join('\n') }, hints, ...(day ? { day } : {}) }
}
const row = (over: Partial<import('../lib/learn/mastery.ts').TopicRow> = {}) => ({
  topicId: topic.id, steps: [], quizBest: null, masteredAt: null, reviewStep: 0, nextReviewAt: null, lastSeenAt: null, ...over,
})

describe('mastery from evidence', () => {
  test('opening or reading a topic never masters it', () => {
    assert.equal(m.masteryOf(topic, undefined, []).status, 'new')
    const read = m.masteryOf(topic, row({ steps: allSteps, lastSeenAt: at(0) }), [])
    assert.equal(read.status, 'learning')
    assert.equal(read.mastered, false)
    assert.ok(read.missing.some((x) => /problem/.test(x)))
  })

  test('all steps, the quiz, the assessment problems, and two honest solves: mastered', () => {
    const attempts = [solve('bs-insert'), solve('bs-range'), solve('bs-find')]
    const r = m.masteryOf(topic, row({ steps: allSteps, quizBest: 0.85 }), attempts)
    assert.equal(r.mastered, true)
    assert.equal(r.status, 'mastered')
    assert.deepEqual(r.missing, [])
  })

  test('solutions revealed before solving don’t count as honest solves', () => {
    const attempts = [solve('bs-insert', { revealed: true }), solve('bs-range', { revealed: true })]
    const r = m.masteryOf(topic, row({ steps: allSteps, quizBest: 1 }), attempts)
    assert.equal(r.mastered, false)
    assert.ok(r.missing.some((x) => /without revealing/.test(x)))
  })

  test('a quiz below 80% isn’t enough', () => {
    const r = m.masteryOf(topic, row({ steps: allSteps, quizBest: 0.6 }), [solve('bs-insert'), solve('bs-range')])
    assert.equal(r.mastered, false)
    assert.ok(r.missing.some((x) => /80%/.test(x)))
  })

  test('reviews: due after a day, then 3, 7, 21, 60 days; a failed review starts over', () => {
    const now = Date.parse('2026-12-02T10:00:00Z')
    const mastered = row({ steps: allSteps, quizBest: 1, masteredAt: at(0), nextReviewAt: new Date(now - 1000).toISOString() })
    assert.equal(m.masteryOf(topic, mastered, [], now).status, 'review')
    let s = { reviewStep: 0 }
    const days: number[] = []
    for (let i = 0; i < 5; i++) {
      const r = m.afterReview(s, true, now)
      days.push(Math.round((Date.parse(r.nextReviewAt) - now) / 86_400_000))
      s = r
    }
    assert.deepEqual(days, [3, 7, 21, 60, 60])
    const failed = m.afterReview({ reviewStep: 3 }, false, now)
    assert.equal(failed.reviewStep, 0)
    assert.equal(Math.round((Date.parse(failed.nextReviewAt) - now) / 86_400_000), 1)
  })
})

describe('skills and recommendations', () => {
  const wrong = (i: number, concept = 'off-by-one'): Attempt => ({ topicId: topic.id, kind: 'quiz', itemId: `q${i}`, ok: false, hints: 0, revealed: false, concepts: [concept], at: at(i) })
  test('a concept answered wrongly again and again is weak; recent answers count most', () => {
    const skills = m.skillsOf([wrong(1), wrong(2), wrong(3), { ...wrong(4), ok: true }])
    const s = skills.find((x) => x.concept === 'off-by-one')!
    assert.equal(m.isWeak(s), true)
    assert.ok(s.score > 0.2 && s.score < 0.5, `the newest (right) answer weighs most: ${s.score}`)
    assert.equal(m.isWeak(m.skillsOf([wrong(1), wrong(2)])[0]), false, 'two attempts aren’t enough to judge')
  })

  test('a weak concept is recommended, with the easiest unsolved problem that practises it', () => {
    const recs = m.recommend(course, [], [wrong(1, 'binary-search'), wrong(2, 'binary-search'), wrong(3, 'binary-search')])
    const weak = recs.find((r) => r.kind === 'weak')!
    assert.equal(weak.topicId, 'binary-search')
    assert.equal(weak.problemId, 'bs-find')
    assert.match(weak.reason, /0% right/)
  })

  test('the next problem is easier while weak, and moves on once solved', () => {
    const weakTries = [1, 2, 3].map((i) => ({ ...wrong(i, 'binary-search'), kind: 'problem' as const, itemId: 'bs-capacity' }))
    assert.equal(m.nextProblem(topic, weakTries), 'bs-find')
    assert.equal(m.nextProblem(topic, [solve('bs-find')]), 'bs-insert')
  })

  test('recurring runtime errors are spotted', () => {
    const errs = [1, 2, 3].map((i) => solve('bs-find', { ok: false, verdict: 'runtime', errorKind: 'java.lang.ArrayIndexOutOfBoundsException', at: at(i) }))
    assert.deepEqual(m.recurringErrors(errs), [{ kind: 'java.lang.ArrayIndexOutOfBoundsException', count: 3 }])
  })
})

describe('grading on the server', () => {
  const items = store.quizItemsOf(topic)
  test('each kind of question is graded against the content', () => {
    const choice = items.get('bs-a-1')!
    assert.equal(store.grade(choice, 1), true)
    assert.equal(store.grade(choice, 0), false)
    const multi = items.get('bs-a-5')!
    assert.equal(store.grade(multi, [3, 0, 1]), true)
    assert.equal(store.grade(multi, [0, 1]), false)
    const out = items.get('bs-a-6')!
    assert.equal(store.grade(out, '  -3 \n'), true)
    const order = items.get('bs-p-4')!
    assert.equal(store.grade(order, (order as { items: string[] }).items), true)
    assert.equal(store.grade(order, [...(order as { items: string[] }).items].reverse()), false)
  })
})

describe('the store', () => {
  test('a learner works through the topic and masters it; another user sees nothing', async () => {
    for (const step of allSteps) await store.record('dsa-java', { type: 'step', topic: topic.id, step, day: '2026-12-02' })
    let s = await store.summary('dsa-java', '2026-12-02')
    assert.equal(s.topics[topic.id].status, 'learning')

    const wrongQuiz = await store.record('dsa-java', { type: 'quiz', topic: topic.id, item: 'bs-p-1', answer: 2 })
    assert.equal(wrongQuiz.ok, false)
    assert.match(String(wrongQuiz.why), /mid = 4/)

    const answers = Object.fromEntries(topic.assessment.quiz.map((q) => [q.id, q.kind === 'choice' ? q.answer : q.kind === 'multi' ? q.answers : q.kind === 'output' ? q.answer : (q as { items: string[] }).items]))
    const a = await store.record('dsa-java', { type: 'assessment', topic: topic.id, answers, day: '2026-12-02' })
    assert.equal(a.score, 1)

    // The server judges the output itself: one wrong hidden answer and it isn't accepted.
    const last = topic.problems.find((x) => x.id === 'bs-insert')!.tests.length - 1
    const fail = await store.record('dsa-java', submission('bs-insert', { wrongAt: last }))
    assert.equal(fail.ok, false, 'accepted only when every test passed')
    const failed = (fail.judged as { verdict: string; failed?: { index: number; expect: unknown } })
    assert.equal(failed.verdict, 'wrong')
    assert.equal(failed.failed?.index, last, 'the first failing test is shown, with its expected output')
    for (const id of ['bs-insert', 'bs-range']) {
      const ok = await store.record('dsa-java', submission(id, { hints: 1, day: '2026-12-02' }))
      assert.equal(ok.ok, true)
    }

    s = await store.summary('dsa-java', '2026-12-02')
    assert.equal(s.topics[topic.id].status, 'mastered')
    assert.equal(s.stats.mastered, 1)
    assert.equal(s.stats.solved, 2)
    assert.equal(s.stats.streak, 1)
    assert.ok(s.badges.some((b) => b.id === 'first-mastery'))
    await runAs(2, async () => {
      const other = await store.summary('dsa-java', '2026-12-02')
      assert.equal(other.stats.mastered, 0)
      assert.equal(other.topics[topic.id].status, 'new')
    })
  })

  test('unknown topics, questions and problems are refused', async () => {
    await assert.rejects(store.record('dsa-java', { type: 'step', topic: 'nope', step: 'understand' }), /No such topic/)
    await assert.rejects(store.record('dsa-java', { type: 'quiz', topic: topic.id, item: 'made-up', answer: 1 }), /No such question/)
    await assert.rejects(store.record('dsa-java', { ...submission('bs-insert'), problem: 'made-up' }), /No such problem/)
    await assert.rejects(store.record('dsa-java', { ...submission('bs-insert'), marker: 'nope' }), /Run the tests/)
    await assert.rejects(store.summary('no-course'), /No such course/)
  })

  test('an assessment question is checked without being recorded', async () => {
    await runAs(3, async () => {
      const q = topic.assessment.quiz[0]
      const right = q.kind === 'choice' ? q.answer : q.kind === 'multi' ? q.answers : q.kind === 'output' ? q.answer : q.items
      const r = await store.record('dsa-java', { type: 'check', topic: topic.id, item: q.id, answer: right })
      assert.equal(r.ok, true)
      assert.deepEqual(r.answer, right)
      assert.ok(String(r.why).length > 10)
      assert.equal((await store.summary('dsa-java', '2026-12-02')).stats.attempts, 0)
      await assert.rejects(store.record('dsa-java', { type: 'check', topic: topic.id, item: 'bs-p-1', answer: 0 }), /No such question/, 'only assessment questions')
    })
  })

  test('a problem solved after opening its solution counts as solved, not solved without help', async () => {
    await runAs(4, async () => {
      await store.markRevealed('dsa-java', 'bs-insert')
      await store.record('dsa-java', submission('bs-insert'))
      await store.record('dsa-java', submission('bs-range'))
      const s = await store.summary('dsa-java', '2026-12-02')
      assert.deepEqual([...s.topics[topic.id].solved].sort(), ['bs-insert', 'bs-range'])
      assert.deepEqual(s.topics[topic.id].solvedHonestly, ['bs-range'])
    })
  })

  test('active time adds up per day, capped per report', async () => {
    await store.record('dsa-java', { type: 'active', ms: 90_000, day: '2026-12-03' })
    await store.record('dsa-java', { type: 'active', ms: 99 * 60_000, day: '2026-12-03' })
    const s = await store.summary('dsa-java', '2026-12-03')
    assert.equal(s.stats.todayMs, 90_000 + 5 * 60_000)
    assert.equal(s.stats.streak, 2)
  })
})
