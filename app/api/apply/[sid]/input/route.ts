/**
 * The live browser: your click, scroll, key or typed text, done on the
 * application's page (to sign in, solve a CAPTCHA, or click through a page the
 * autofill couldn't). Refused while the automation is working on the page.
 */
import { canControl, remoteFetch } from '@/lib/apply/remote-client'
import { parseInput } from '@/lib/apply/remote-input'
import { addEvent, getSession } from '@/lib/apply/sessions'
import { HttpError, handler, intParam, json, readJson } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

// One "you took over" event per application per few minutes, not one per click.
const lastNoted = new Map<number, number>()

export const POST = handler(async (req: Request, ctx: { params: Promise<{ sid: string }> }) => {
  const sid = intParam((await ctx.params).sid)
  const s = await getSession(sid)
  if (!s) throw new HttpError(404, 'Application not found')
  const why = canControl(s)
  if (why) throw new HttpError(409, why)
  const input = parseInput(await readJson(req))
  if (typeof input === 'string') throw new HttpError(400, input)
  const r = await remoteFetch(`/input?sid=${sid}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) })
  if (r.status === 404) throw new HttpError(404, 'The browser page isn’t open. Press “Continue filling” to open it again.')
  if (!r.ok) throw new HttpError(r.status === 400 ? 400 : 502, (await r.text().catch(() => '')) || 'That didn’t work. Try again.')
  if (Date.now() - (lastNoted.get(sid) ?? 0) > 5 * 60_000) {
    lastNoted.set(sid, Date.now())
    await addEvent(sid, 'browser.used', 'user', {})
  }
  return json({ ok: true })
})
