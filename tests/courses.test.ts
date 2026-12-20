/**
 * The first two courses now live in the interactive courses (/learn), stored
 * in the database. What's left here is a titles-only index of their lessons,
 * for data saved before the move (interview debriefs, older progress), and
 * the day and streak helpers every course uses.
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { applyProgress, EMPTY_PROGRESS, findCourse, learnPath, LESSON_COURSES, lessonsOf, longestStreak, normalizeProgress, recentDays, streakOf } from '@/lib/courses'
import { topicsOf } from '@/lib/learn'
import { findSourceCourse } from '@/lib/learn/source'

describe('the old lessons, titles only', () => {
  test('both courses are listed, with unique, URL-safe ids', () => {
    assert.deepEqual(LESSON_COURSES.map((c) => c.slug), ['dsa', 'system-design'])
    const safe = /^[a-z0-9-]+$/
    for (const c of LESSON_COURSES) {
      const lessons = lessonsOf(c).map((r) => r.lesson.id)
      assert.equal(new Set(lessons).size, lessons.length, `${c.slug} lesson ids`)
      for (const id of [...c.modules.map((m) => m.id), ...lessons]) assert.match(id, safe)
      const probs = lessonsOf(c).flatMap((r) => r.lesson.practice ?? [])
      assert.equal(new Set(probs).size, probs.length, `${c.slug} duplicate practice problem`)
    }
  })

  test('every lesson is a topic of the course that teaches it now, with the same id', () => {
    for (const c of LESSON_COURSES) {
      const now = findSourceCourse(c.learn)
      assert.ok(now, `${c.slug} → ${c.learn}`)
      const ids = new Set(topicsOf(now!).map((r) => r.topic.id))
      for (const { lesson } of lessonsOf(c)) assert.ok(ids.has(lesson.id), `${c.slug}/${lesson.id} is a topic of ${c.learn}`)
    }
    assert.equal(learnPath(findCourse('dsa')!, 'hashing'), '/learn/python-patterns/hashing')
  })

  test('every LeetCode problem of the old course is still in the new one, as practice', () => {
    const now = findSourceCourse('python-patterns')!
    const urls = new Set(topicsOf(now).flatMap((r) => (r.topic.morePractice ?? []).map((m) => m.url)))
    for (const id of lessonsOf(findCourse('dsa')!).flatMap((r) => r.lesson.practice ?? [])) {
      assert.ok(urls.has(`https://leetcode.com/problems/${id}/`), id)
    }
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
