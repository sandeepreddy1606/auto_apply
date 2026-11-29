/** One mock interview: read it, start its clock (PATCH {action:'begin'}), or delete it. */
import { beginSession, deleteSession, getSession } from '@/lib/interviews/store'
import { detail, handler, json, readJson } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

export const GET = handler(async (_req: Request, ctx: Ctx) => json(await getSession((await ctx.params).id)))

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  await deleteSession((await ctx.params).id)
  return json({ ok: true })
})

export const PATCH = handler(async (req: Request, ctx: Ctx) => {
  const b = await readJson(req)
  if (b.action !== 'begin') return detail('Unknown action.', 400)
  return json(await beginSession((await ctx.params).id))
})
