/**
 * One mock interview.
 *
 *   GET     the session, with the server's clock (serverNow) for the countdown;
 *           a debrief stuck in "scoring" too long becomes "failed" here, and
 *           while scoring, `worker` says whether the background worker that
 *           writes it is running
 *   PATCH   { action: 'begin', tab, takeover? }   join or rejoin from this tab (starts the clock)
 *           { action: 'heartbeat', tab, mon }     still in the room (mon: the room's monitor is running)
 *           { action: 'end' }                     end it without the debrief (from any tab)
 *
 * Interviews can't be deleted: the integrity log has to survive them.
 */
import { beginSession, endSession, expireStuckScoring, getSession, heartbeat } from '@/lib/interviews/store'
import type { Session } from '@/lib/interviews'
import { asString, detail, handler, json, readJson } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

const withClock = (s: Session, extra: Record<string, unknown> = {}) => ({ ...s, serverNow: new Date().toISOString(), ...extra })

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const s = await expireStuckScoring(await getSession((await ctx.params).id))
  if (s.status !== 'scoring') return json(withClock(s))
  const { heartbeatAge } = await import('@/lib/server/worker-supervisor')
  const hb = await heartbeatAge().catch(() => ({ ageMs: null }))
  return json(withClock(s, { worker: hb.ageMs != null && hb.ageMs < 30_000 ? 'ok' : 'down' }))
})

export const PATCH = handler(async (req: Request, ctx: Ctx) => {
  const id = (await ctx.params).id
  const b = await readJson(req)
  const tab = asString(b.tab).slice(0, 64)
  if (b.action === 'end') return json(withClock(await endSession(id)))
  if (!tab) return detail('Missing tab id.', 400)
  if (b.action === 'begin') return json(withClock(await beginSession(id, tab, b.takeover === true)))
  if (b.action === 'heartbeat') {
    const mon = b.mon && typeof b.mon === 'object' ? { sent: Math.max(0, Math.round(Number((b.mon as { sent?: unknown }).sent) || 0)) } : null
    return json(withClock(await heartbeat(id, tab, mon)))
  }
  return detail('Unknown action.', 400)
})
