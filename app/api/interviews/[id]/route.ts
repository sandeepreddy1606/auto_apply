/** One mock interview: read it, or delete it. */
import { deleteSession, getSession } from '@/lib/interviews/store'
import { handler, json } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

export const GET = handler(async (_req: Request, ctx: Ctx) => json(await getSession((await ctx.params).id)))

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  await deleteSession((await ctx.params).id)
  return json({ ok: true })
})
