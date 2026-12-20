/**
 * One topic, as the learner sees it: the lesson, quizzes without their
 * answers, problems with their sample tests only, and no solutions
 * (lib/learn/public.ts). Answers are checked through /api/learn/<course>/events.
 *
 *   GET
 */
import { publicTopic } from '@/lib/learn/public'
import { courseOr404, topicOr404 } from '@/lib/learn/store'
import { handler, json } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ course: string; topic: string }> }

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const { course, topic } = await ctx.params
  return json(publicTopic(topicOr404(await courseOr404(course), topic)))
})
