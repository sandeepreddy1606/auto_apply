/**
 * The inputs of every test of a problem, in order, for Submit: the browser
 * runs the learner's code on them and sends what it printed to
 * /api/learn/<course>/events, where it's checked against the expected
 * outputs. Those never leave the server.
 *
 *   GET → { tests: [{ args }] }
 */
import { courseOr404, problemOr404, topicOr404 } from '@/lib/learn/store'
import { handler, json } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ course: string; topic: string; problem: string }> }

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const { course, topic, problem } = await ctx.params
  const p = problemOr404(topicOr404(await courseOr404(course), topic), problem)
  return json({ tests: p.tests.map((t) => ({ args: t.args })) })
})
