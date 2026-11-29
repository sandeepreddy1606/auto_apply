/**
 * Mock interviews: list past sessions, or create a new one. Creating is
 * instant: the interviewer's opening streams from /turn when the candidate joins.
 */
import { parseNewSession, summaryOf } from '@/lib/interviews'
import { createSession, loadSessions } from '@/lib/interviews/store'
import { detail, handler, json, readJson } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

export const GET = handler(async () => json((await loadSessions()).map(summaryOf)))

export const POST = handler(async (req: Request) => {
  const input = parseNewSession(await readJson(req))
  if (typeof input === 'string') return detail(input, 400)
  return json(await createSession(input))
})
