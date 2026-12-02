/**
 * The live browser: a picture of what the application's page shows right now.
 * 204 with X-Live-State: closed (the page isn't open: timed out, or not
 * started) or offline (the worker is restarting).
 */
import { canWatch, remoteFetch } from '@/lib/apply/remote-client'
import { getSession } from '@/lib/apply/sessions'
import { HttpError, handler, intParam } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

export const GET = handler(async (_req: Request, ctx: { params: Promise<{ sid: string }> }) => {
  const sid = intParam((await ctx.params).sid)
  const s = await getSession(sid)
  if (!s) throw new HttpError(404, 'Application not found')
  if (!canWatch(s)) throw new HttpError(410, 'This application is finished.')
  // A closed page or a restarting worker are normal states, not errors:
  // 204 with X-Live-State says which, and the view waits and checks again.
  const state = (v: string) => new Response(null, { status: 204, headers: { 'X-Live-State': v, 'Cache-Control': 'no-store' } })
  let r: Response
  try {
    r = await remoteFetch(`/screen?sid=${sid}`)
  } catch {
    return state('offline')
  }
  if (r.status === 404) return state('closed')
  if (!r.ok) throw new HttpError(502, 'Couldn’t capture the page. Try again.')
  return new Response(await r.arrayBuffer(), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'no-store',
      'X-Page-Url': r.headers.get('X-Page-Url') ?? '',
      'X-Page-Title': r.headers.get('X-Page-Title') ?? '',
    },
  })
})
