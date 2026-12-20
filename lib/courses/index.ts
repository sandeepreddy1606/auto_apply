/**
 * The first two courses' lessons (titles only; their content is in the
 * interactive courses now, see lib/courses/lessons.ts), the study progress
 * recorded against them, and the day and streak helpers every course uses.
 */
import { LESSON_COURSES } from './lessons'
import type { LessonCourse, LessonEntry, LessonModule } from './lessons'

export { LESSON_COURSES } from './lessons'
export type { LessonCourse, LessonEntry, LessonModule } from './lessons'

export function findCourse(slug: string): LessonCourse | undefined {
  return LESSON_COURSES.find((c) => c.slug === slug)
}

export interface LessonRef {
  module: LessonModule
  moduleIndex: number
  lesson: LessonEntry
  /** Position in the whole course, 0-based. */
  index: number
}

/** Every lesson in course order, with its module. */
export function lessonsOf(course: LessonCourse): LessonRef[] {
  const out: LessonRef[] = []
  course.modules.forEach((module, moduleIndex) => {
    for (const lesson of module.lessons) out.push({ module, moduleIndex, lesson, index: out.length })
  })
  return out
}

export function findLesson(course: LessonCourse, id: string): LessonRef | undefined {
  return lessonsOf(course).find((r) => r.lesson.id === id)
}

/** Where a lesson is taught now: its topic in the interactive course. */
export const learnPath = (course: LessonCourse, lessonId: string) => `/learn/${course.learn}/${lessonId}`

// ---------- progress ----------

/** What is stored per user: completed lessons, solved problems, last lesson
    opened, and how many items were finished on each day (YYYY-MM-DD). */
export interface CourseProgress {
  lessons: Record<string, string[]>
  problems: Record<string, string[]>
  last: Record<string, string>
  days: Record<string, number>
}

export const EMPTY_PROGRESS: CourseProgress = { lessons: {}, problems: {}, last: {}, days: {} }

/** `day` is the learner's local date, so streaks follow their calendar. */
export type ProgressChange =
  | { course: string; kind: 'lesson' | 'problem'; id: string; done: boolean; day?: string }
  | { course: string; kind: 'visit'; id: string }

const DAY = /^\d{4}-\d{2}-\d{2}$/
/** Days of activity kept: a bit over a year. */
const KEEP_DAYS = 400

/** Coerce whatever was stored into a well-formed progress object. */
export function normalizeProgress(v: unknown): CourseProgress {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<CourseProgress>
  const lists = (x: unknown): Record<string, string[]> => {
    const out: Record<string, string[]> = {}
    if (x && typeof x === 'object') {
      for (const [k, arr] of Object.entries(x)) if (Array.isArray(arr)) out[k] = arr.filter((s) => typeof s === 'string')
    }
    return out
  }
  const last: Record<string, string> = {}
  if (o.last && typeof o.last === 'object') {
    for (const [k, s] of Object.entries(o.last)) if (typeof s === 'string') last[k] = s
  }
  const days: Record<string, number> = {}
  if (o.days && typeof o.days === 'object') {
    for (const [k, n] of Object.entries(o.days)) if (DAY.test(k) && typeof n === 'number' && n > 0) days[k] = Math.floor(n)
  }
  return { lessons: lists(o.lessons), problems: lists(o.problems), last, days }
}

/**
 * Apply one change, or return an error message if it does not refer to a real
 * course, lesson or problem. Pure, so the API route and tests share it.
 */
export function applyProgress(p: CourseProgress, c: ProgressChange): CourseProgress | string {
  const course = findCourse(c.course)
  if (!course) return 'Unknown course'
  const ref = c.kind === 'problem' ? null : findLesson(course, c.id)
  if (c.kind !== 'problem' && !ref) return 'Unknown lesson'
  if (c.kind === 'problem' && !lessonsOf(course).some((r) => r.lesson.practice?.includes(c.id))) return 'Unknown problem'

  const next: CourseProgress = {
    lessons: { ...p.lessons },
    problems: { ...p.problems },
    last: { ...p.last },
    days: { ...p.days },
  }
  if (c.kind === 'visit') {
    next.last[course.slug] = c.id
    return next
  }
  const key = c.kind === 'lesson' ? 'lessons' : 'problems'
  const set = new Set(next[key][course.slug] ?? [])
  const had = set.has(c.id)
  if (c.done) set.add(c.id)
  else set.delete(c.id)
  next[key][course.slug] = [...set]
  // Count finished items per day; an untick the same day takes one back.
  const day = c.day && DAY.test(c.day) ? c.day : new Date().toISOString().slice(0, 10)
  if (c.done && !had) next.days[day] = (next.days[day] ?? 0) + 1
  if (!c.done && had && next.days[day]) {
    next.days[day] -= 1
    if (!next.days[day]) delete next.days[day]
  }
  const keys = Object.keys(next.days).sort()
  for (const k of keys.slice(0, Math.max(0, keys.length - KEEP_DAYS))) delete next.days[k]
  return next
}

// ---------- activity ----------

/** Local calendar date as YYYY-MM-DD. */
export function localDay(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function shift(day: string, by: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return localDay(new Date(y, m - 1, d + by))
}

/** Consecutive days with activity, ending today (or yesterday, so a streak
    is not lost before you have studied today). */
export function streakOf(days: Record<string, number>, today: string): number {
  let d = days[today] ? today : shift(today, -1)
  let n = 0
  while (days[d]) {
    n++
    d = shift(d, -1)
  }
  return n
}

/** The longest run of consecutive active days ever recorded. */
export function longestStreak(days: Record<string, number>): number {
  let best = 0
  for (const d of Object.keys(days)) {
    if (days[shift(d, -1)]) continue // only count runs from their first day
    let n = 0
    let k = d
    while (days[k]) {
      n++
      k = shift(k, 1)
    }
    best = Math.max(best, n)
  }
  return best
}

/** The last `count` days, oldest first, with the items finished on each. */
export function recentDays(days: Record<string, number>, today: string, count: number): { day: string; n: number }[] {
  return Array.from({ length: count }, (_, i) => {
    const day = shift(today, i - count + 1)
    return { day, n: days[day] ?? 0 }
  })
}
