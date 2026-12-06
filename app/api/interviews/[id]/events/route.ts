/**
 * An interview's integrity log.
 *
 *   GET   the events, oldest first, and what they add up to (risk band)
 *   POST  { tab, events: [...] }  a batch from the room's monitor; checked,
 *         de-duplicated by event id and appended (nothing can be edited or
 *         removed). Only the tab holding the interview may report.
 */
import { integrityReport, recordBrowserEvents } from '@/lib/interviews/events'
import { getSession } from '@/lib/interviews/store'
import { asString, handler, json, readJson } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const s = await getSession((await ctx.params).id)
  return json(await integrityReport(s.id))
})

export const POST = handler(async (req: Request, ctx: Ctx) => {
  const s = await getSession((await ctx.params).id)
  const b = await readJson(req)
  return json(await recordBrowserEvents(s, asString(b.tab).slice(0, 64), b.events))
})
