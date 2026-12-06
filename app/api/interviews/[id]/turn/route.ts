/**
 * One interviewer turn, streamed as newline-delimited JSON:
 *   {"say": "A sentence."}                      as soon as each spoken sentence is ready
 *   {"session": {...}}                          the saved session (with serverNow), last
 *   {"error": "...", "status": 503, "code": …}  if the turn failed (nothing was saved)
 *
 * Body: { opening: true, tab } for the first turn, otherwise the answer
 * { text, hint, code, run, voice, final?, screen?, tab, turnId }. `screen` is a
 * snapshot of the shared screen ({ type, data: base64 }), shown to the
 * interviewer with this answer and never stored. `turnId` makes a retry
 * safe: the same id returns the saved reply. `final` means the room's time ran
 * out: whatever was said is the last answer and the interviewer closes.
 *
 * If the browser goes away mid-reply, the stream is cancelled and the AI
 * generation stops with it.
 */
import { cleanScreen, cleanVoice } from '@/lib/interviews'
import { streamTurn } from '@/lib/interviews/store'
import { HttpError, asString, handler, readJson } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

export const POST = handler(async (req: Request, ctx: Ctx) => {
  const id = (await ctx.params).id
  const b = await readJson(req)
  const meta = { tab: asString(b.tab).slice(0, 64), turnId: asString(b.turnId).slice(0, 64) }
  const answer = b.opening === true
    ? null
    : { text: asString(b.text), hint: b.hint === true, code: asString(b.code), run: asString(b.run), voice: cleanVoice(b.voice), final: b.final === true, screen: cleanScreen(b.screen) }
  const gen = streamTurn(id, answer, meta)
  // Fail fast (before streaming starts) on bad input, so the client gets a normal error.
  const first = await gen.next()
  const enc = new TextEncoder()
  const line = (o: unknown) => enc.encode(`${JSON.stringify(o)}\n`)
  const stamp = <T extends object>(s: T) => ({ ...s, serverNow: new Date().toISOString() })
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        let r = first
        while (!r.done) {
          controller.enqueue(line(r.value))
          r = await gen.next()
        }
        controller.enqueue(line({ session: stamp(r.value) }))
      } catch (e) {
        const status = e instanceof HttpError ? e.status : 500
        const code = e instanceof HttpError ? e.code : undefined
        controller.enqueue(line({ error: (e as Error).message || 'The interviewer couldn’t answer.', status, ...(code ? { code } : {}) }))
      } finally {
        try {
          controller.close()
        } catch {
          /* the client went away */
        }
      }
    },
    cancel() {
      // The browser left: stop the generator, which stops the AI generation.
      void gen.return(undefined as never)
    },
  })
  return new Response(body, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } })
})
