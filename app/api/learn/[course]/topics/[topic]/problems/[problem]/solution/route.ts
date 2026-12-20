/**
 * A problem's solutions (every approach, with its code and costs). Opening
 * them is recorded: a problem solved afterwards doesn't count as solved
 * without help (lib/learn/mastery.ts).
 *
 *   POST → { approaches }
 */
import { courseOr404, markRevealed, problemOr404, topicOr404 } from '@/lib/learn/store'
import { handler, json } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ course: string; topic: string; problem: string }> }

export const POST = handler(async (_req: Request, ctx: Ctx) => {
  const { course, topic, problem } = await ctx.params
  const c = await courseOr404(course)
  const p = problemOr404(topicOr404(c, topic), problem)
  await markRevealed(c.slug, p.id)
  return json({ approaches: p.approaches })
})
