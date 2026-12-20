/**
 * Record learning: a step finished, a quiz answer (graded here), an
 * assessment question checked (graded here, not recorded), an assessment or
 * review (graded here), a problem submission (its output judged here against
 * every test), a visit, or active time. Returns the topic's mastery after the
 * change (lib/learn/store.ts).
 *
 *   POST { type: 'visit' | 'step' | 'quiz' | 'check' | 'assessment' | 'review' | 'problem' | 'active', ... }
 */
import { record } from '@/lib/learn/store'
import type { LearnEvent } from '@/lib/learn/store'
import { detail, handler, json, readJson } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ course: string }> }

const TYPES = new Set(['visit', 'step', 'quiz', 'check', 'assessment', 'review', 'problem', 'active'])

export const POST = handler(async (req: Request, ctx: Ctx) => {
  const b = await readJson<Record<string, unknown>>(req)
  if (!TYPES.has(String(b.type))) return detail('Unknown event type.', 400)
  if (b.type !== 'active' && typeof b.topic !== 'string') return detail('Say which topic.', 400)
  return json(await record((await ctx.params).course, b as unknown as LearnEvent))
})
