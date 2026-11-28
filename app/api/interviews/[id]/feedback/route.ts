/** End the interview and get the debrief. */
import { finish } from '@/lib/interviews/store'
import { handler, json } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

export const POST = handler(async (_req: Request, ctx: Ctx) => json(await finish((await ctx.params).id)))
