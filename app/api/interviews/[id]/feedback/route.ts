/**
 * Ask for the debrief: ends the interview if it's still running and queues
 * the writing once (asking again doesn't write it twice). Returns the session
 * with status "scoring"; check back with GET /api/interviews/:id.
 */
import { requestDebrief } from '@/lib/interviews/store'
import { asString, handler, json, readJson } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

export const POST = handler(async (req: Request, ctx: Ctx) => {
  const b = await readJson(req).catch(() => ({}) as Record<string, unknown>)
  const s = await requestDebrief((await ctx.params).id, asString(b.tab))
  return json({ ...s, serverNow: new Date().toISOString() })
})
