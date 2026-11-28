/**
 * Course content is hand-written data, so check its shape: unique ids, real
 * practice links, every lesson has content, and progress changes behave.
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { applyProgress, COURSES, EMPTY_PROGRESS, findCourse, lessonsOf, longestStreak, nextLesson, normalizeProgress, problemsOf, recentDays, statsOf, streakOf } from '@/lib/courses'

describe('course content', () => {
  test('both courses exist with modules and lessons', () => {
    assert.deepEqual(COURSES.map((c) => c.slug), ['dsa', 'system-design'])
    for (const c of COURSES) {
      const s = statsOf(c)
      assert.ok(s.modules >= 8, `${c.slug} modules`)
      assert.ok(s.lessons >= 18, `${c.slug} lessons`)
      assert.ok(c.outcomes.length && c.plan.length && c.resources.length)
    }
  })

  test('ids are unique and URL-safe', () => {
    const safe = /^[a-z0-9-]+$/
    for (const c of COURSES) {
      const mods = c.modules.map((m) => m.id)
      assert.equal(new Set(mods).size, mods.length, `${c.slug} module ids`)
      const lessons = lessonsOf(c).map((r) => r.lesson.id)
      assert.equal(new Set(lessons).size, lessons.length, `${c.slug} lesson ids`)
      for (const id of [...mods, ...lessons]) assert.match(id, safe)
      const probs = lessonsOf(c).flatMap((r) => r.lesson.practice ?? []).map((p) => p.id)
      assert.equal(new Set(probs).size, probs.length, `${c.slug} duplicate practice problem`)
    }
  })

  test('every lesson has real content', () => {
    for (const c of COURSES) {
      for (const { lesson } of lessonsOf(c)) {
        assert.ok(lesson.summary.length > 20, lesson.id)
        assert.ok(lesson.blocks.length >= 2, lesson.id)
        assert.ok(lesson.minutes >= 10 && lesson.minutes <= 90, lesson.id)
        for (const b of lesson.blocks) {
          if (b.t === 'table') for (const r of b.rows) assert.equal(r.length, b.head.length, `${lesson.id} table row width`)
          if (b.t === 'code') assert.ok(!b.code.includes('\t'), `${lesson.id} code uses spaces`)
        }
      }
    }
  })

  test('DSA practice links are free LeetCode problem URLs, ordered by difficulty', () => {
    const rank = { Easy: 0, Medium: 1, Hard: 2 }
    const dsa = findCourse('dsa')!
    for (const { lesson } of lessonsOf(dsa)) {
      if (lesson.id === 'big-o' || lesson.id === 'method') continue
      assert.ok(lesson.practice?.length, `${lesson.id} has practice`)
      let prev = 0
      for (const p of lesson.practice!) {
        assert.equal(p.url, `https://leetcode.com/problems/${p.id}/`)
        assert.match(p.id, /^[a-z0-9-]+$/)
        assert.ok(rank[p.level] >= prev, `${lesson.id}: ${p.id} is out of order`)
        prev = rank[p.level]
      }
    }
    assert.ok(statsOf(dsa).problems >= 100)
  })

  test('problemsOf numbers every practice problem once, in course order', () => {
    const dsa = findCourse('dsa')!
    const all = problemsOf(dsa)
    assert.equal(all.length, statsOf(dsa).problems)
    assert.deepEqual(all.map((r) => r.n), all.map((_, i) => i + 1))
    assert.ok(all.every((r) => r.ref.lesson.practice?.includes(r.problem)))
    assert.equal(problemsOf(findCourse('system-design')!).length, 0)
  })

  test('system design case studies all end with an exercise', () => {
    const sd = findCourse('system-design')!
    const cases = lessonsOf(sd).filter((r) => r.module.id.startsWith('cases'))
    assert.ok(cases.length >= 8)
    for (const r of cases) assert.ok(r.lesson.exercise && r.lesson.exercise.checklist.length >= 5, r.lesson.id)
  })
})

describe('course progress', () => {
  test('tick and untick a lesson and a problem', () => {
    let p = applyProgress(EMPTY_PROGRESS, { course: 'dsa', kind: 'lesson', id: 'hashing', done: true })
    assert.notEqual(typeof p, 'string')
    p = applyProgress(p as typeof EMPTY_PROGRESS, { course: 'dsa', kind: 'problem', id: 'two-sum', done: true })
    assert.deepEqual((p as typeof EMPTY_PROGRESS).lessons.dsa, ['hashing'])
    assert.deepEqual((p as typeof EMPTY_PROGRESS).problems.dsa, ['two-sum'])
    p = applyProgress(p as typeof EMPTY_PROGRESS, { course: 'dsa', kind: 'lesson', id: 'hashing', done: false })
    assert.deepEqual((p as typeof EMPTY_PROGRESS).lessons.dsa, [])
    assert.deepEqual(EMPTY_PROGRESS.lessons, {}, 'input is not mutated')
  })

  test('rejects unknown courses, lessons and problems', () => {
    assert.equal(applyProgress(EMPTY_PROGRESS, { course: 'nope', kind: 'visit', id: 'x' }), 'Unknown course')
    assert.equal(applyProgress(EMPTY_PROGRESS, { course: 'dsa', kind: 'lesson', id: 'nope', done: true }), 'Unknown lesson')
    assert.equal(applyProgress(EMPTY_PROGRESS, { course: 'system-design', kind: 'problem', id: 'two-sum', done: true }), 'Unknown problem')
  })

  test('continue picks the first unfinished lesson from where you were', () => {
    const dsa = findCourse('dsa')!
    assert.equal(nextLesson(dsa, EMPTY_PROGRESS)?.lesson.id, 'big-o')
    const p = normalizeProgress({ lessons: { dsa: ['big-o', 'method', 'hashing'] }, last: { dsa: 'hashing' } })
    assert.equal(nextLesson(dsa, p)?.lesson.id, 'prefix-sums')
    const back = normalizeProgress({ lessons: { dsa: ['hashing'] }, last: { dsa: 'hashing' } })
    assert.equal(nextLesson(dsa, back)?.lesson.id, 'prefix-sums', 'moves forward from the last visit')
  })

  test('normalizes junk from storage', () => {
    assert.deepEqual(normalizeProgress(null), { lessons: {}, problems: {}, last: {}, days: {} })
    assert.deepEqual(
      normalizeProgress({ lessons: { dsa: ['a', 3] }, last: { dsa: 5 }, days: { '2026-11-02': 2, junk: 4, '2026-11-03': -1 } }),
      { lessons: { dsa: ['a'] }, problems: {}, last: {}, days: { '2026-11-02': 2 } },
    )
  })

  test('counts finished items per day, once each, and an untick takes one back', () => {
    const day = '2026-11-20'
    let p = applyProgress(EMPTY_PROGRESS, { course: 'dsa', kind: 'problem', id: 'two-sum', done: true, day }) as typeof EMPTY_PROGRESS
    p = applyProgress(p, { course: 'dsa', kind: 'problem', id: 'two-sum', done: true, day }) as typeof EMPTY_PROGRESS
    p = applyProgress(p, { course: 'dsa', kind: 'lesson', id: 'hashing', done: true, day }) as typeof EMPTY_PROGRESS
    assert.equal(p.days[day], 2)
    p = applyProgress(p, { course: 'dsa', kind: 'lesson', id: 'hashing', done: false, day }) as typeof EMPTY_PROGRESS
    assert.equal(p.days[day], 1)
  })

  test('streak runs back from today, or from yesterday before you study today', () => {
    const days = { '2026-11-25': 1, '2026-11-26': 3, '2026-11-27': 1 }
    assert.equal(streakOf(days, '2026-11-27'), 3)
    assert.equal(streakOf(days, '2026-11-28'), 3)
    assert.equal(streakOf(days, '2026-11-29'), 0)
    assert.equal(streakOf({ '2026-02-28': 1, '2026-03-01': 1 }, '2026-03-01'), 2, 'crosses month ends')
    assert.equal(longestStreak({ ...days, '2026-10-01': 1, '2026-10-02': 1, '2026-10-03': 1, '2026-10-04': 1 }), 4)
    assert.equal(longestStreak({}), 0)
    const week = recentDays(days, '2026-11-28', 7)
    assert.equal(week.length, 7)
    assert.deepEqual(week.slice(-4).map((d) => d.n), [1, 3, 1, 0])
  })
})
