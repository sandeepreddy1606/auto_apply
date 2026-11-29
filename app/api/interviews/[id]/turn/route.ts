/**
 * One interviewer turn, streamed as newline-delimited JSON:
 *   {"say": "A sentence."}            as soon as each spoken sentence is ready
 *   {"session": {...}}                the saved session, last
 *   {"error": "...", "status": 503}   if the turn failed (nothing was saved)
 * Body: { opening: true } for the first turn, otherwise the answer
 * { text, hint, code, run, voice }.
 */
import { cleanVoice } from '@/lib/interviews'
import { streamTurn } from '@/lib/interviews/store'
import { HttpError, asString, handler, readJson } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

export const POST = handler(async (req: Request, ctx: Ctx) => {
  const id = (await ctx.params).id
  const b = await readJson(req)
  const answer = b.opening === true ? null : { text: asString(b.text), hint: b.hint === true, code: asString(b.code), run: asString(b.run), voice: cleanVoice(b.voice) }
  const gen = streamTurn(id, answer)
  // Fail fast (before streaming starts) on bad input, so the client gets a normal error.
  const first = await gen.next()
  const enc = new TextEncoder()
  const line = (o: unknown) => enc.encode(`${JSON.stringify(o)}\n`)
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        let r = first
        while (!r.done) {
          controller.enqueue(line(r.value))
          r = await gen.next()
        }
        controller.enqueue(line({ session: r.value }))
      } catch (e) {
        const status = e instanceof HttpError ? e.status : 500
        controller.enqueue(line({ error: (e as Error).message || 'The interviewer couldn’t answer.', status }))
      } finally {
        controller.close()
      }
    },
    cancel() {
      void gen.return(undefined as never)
    },
  })
  return new Response(body, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } })
})
