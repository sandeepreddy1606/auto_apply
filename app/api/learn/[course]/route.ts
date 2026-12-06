/**
 * A learner's state in one interactive course: per-topic mastery, stats,
 * skills, recurring errors, recommendations, the daily problem and badges
 * (lib/learn/store.ts summary).
 *
 *   GET ?today=YYYY-MM-DD   (the learner's local day, for streaks and goals)
 */
import { summary } from '@/lib/learn/store'
import { handler, json } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ course: string }> }

export const GET = handler(async (req: Request, ctx: Ctx) => {
  const today = new URL(req.url).searchParams.get('today') ?? undefined
  return json(await summary((await ctx.params).course, today && /^\d{4}-\d{2}-\d{2}$/.test(today) ? today : undefined))
})
