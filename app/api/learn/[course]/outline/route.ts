/**
 * One course as an outline: details, parts, modules and a short head per
 * topic (lib/learn/public.ts). No lessons, no answers.
 *
 *   GET
 */
import { outlineOf } from '@/lib/learn/public'
import { courseOr404 } from '@/lib/learn/store'
import { handler, json } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ course: string }> }

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  return json(outlineOf(await courseOr404((await ctx.params).course)))
})
