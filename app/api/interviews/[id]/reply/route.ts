/** Send an answer (or ask for a hint); returns the session with the interviewer's reply. */
import { reply } from '@/lib/interviews/store'
import { asString, handler, json, readJson } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

export const POST = handler(async (req: Request, ctx: Ctx) => {
  const b = await readJson(req)
  return json(await reply((await ctx.params).id, asString(b.text), b.hint === true))
})
