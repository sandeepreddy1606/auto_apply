/**
 * The courses as authored: content/<course>/ in the repository, checked by the
 * content tests (every example, solution and quiz answer run on real Java and
 * Python). This is the seed, not what the app reads: `npm run learn:seed`
 * writes it into the database (lib/learn/catalog.ts), and the app serves the
 * database. Only the seed script and the tests import this file; a test makes
 * sure nothing under app/ or components/ does.
 */
import { DSA_JAVA } from '@/content/dsa-java/course'
import { PYTHON_PATTERNS } from '@/content/python-patterns/course'
import { SYSTEM_DESIGN } from '@/content/system-design/course'

import type { LearnCourse } from './types'

/** In the order the Courses page lists them. */
export const SOURCE_COURSES: LearnCourse[] = [PYTHON_PATTERNS, DSA_JAVA, SYSTEM_DESIGN]

export function findSourceCourse(slug: string): LearnCourse | undefined {
  return SOURCE_COURSES.find((c) => c.slug === slug)
}
