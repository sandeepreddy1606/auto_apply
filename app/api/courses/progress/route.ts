/**
 * Course progress: which lessons are done, which practice problems are solved,
 * and the last lesson opened. Stored as one JSON value in the kv table.
 */
import { applyProgress, normalizeProgress } from '@/lib/courses'
import type { ProgressChange } from '@/lib/courses'
import { detail, handler, json, readJson } from '@/lib/server/http'
import { kvGet, kvSet } from '@/lib/tasks/queue'

export const dynamic = 'force-dynamic'

const KEY = 'courses.progress'

const load = async () => normalizeProgress((await kvGet<unknown>(KEY))?.value)

export const GET = handler(async () => json(await load()))

export const POST = handler(async (req: Request) => {
  const b = (await readJson(req)) as Partial<ProgressChange> & { done?: unknown }
  if (typeof b.course !== 'string' || typeof b.id !== 'string' || !['lesson', 'problem', 'visit'].includes(String(b.kind))) {
    return detail('Send { course, kind: lesson | problem | visit, id, done }', 400)
  }
  const change = (b.kind === 'visit'
    ? { course: b.course, kind: 'visit', id: b.id }
    : { course: b.course, kind: b.kind, id: b.id, done: b.done === true, day: typeof (b as { day?: unknown }).day === 'string' ? (b as { day: string }).day : undefined }) as ProgressChange
  const next = applyProgress(await load(), change)
  if (typeof next === 'string') return detail(next, 404)
  await kvSet(KEY, next)
  return json(next)
})
