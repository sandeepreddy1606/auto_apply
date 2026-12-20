/**
 * Every interactive course, as an outline: details, parts, modules and a
 * short head per topic (lib/learn/public.ts). No lessons, no answers.
 *
 *   GET
 */
import { listCourses } from '@/lib/learn/catalog'
import { outlineOf } from '@/lib/learn/public'
import { detail, handler, json } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

export const GET = handler(async () => {
  const courses = await listCourses()
  if (!courses.length) return detail('The courses aren’t loaded yet. Run `npm run learn:seed` on the server.', 503, 'not_seeded')
  return json({ courses: courses.map(outlineOf) })
})
