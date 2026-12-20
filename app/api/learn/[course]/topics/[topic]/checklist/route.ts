/**
 * A design exercise's checklist: what a strong answer covers, sent once the
 * learner has written their design and asks to check it.
 *
 *   POST → { checklist }
 */
import { courseOr404, topicOr404 } from '@/lib/learn/store'
import { handler, HttpError, json } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ course: string; topic: string }> }

export const POST = handler(async (_req: Request, ctx: Ctx) => {
  const { course, topic } = await ctx.params
  const t = topicOr404(await courseOr404(course), topic)
  if (!t.design) throw new HttpError(404, 'This topic has no design exercise.', 'not_found')
  return json({ checklist: t.design.checklist })
})
