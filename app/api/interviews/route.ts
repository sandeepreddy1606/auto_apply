/**
 * Mock interviews: list past sessions, or start a new one (the interviewer's
 * opening message comes back with it).
 */
import { parseNewSession, summaryOf } from '@/lib/interviews'
import { loadSessions, startSession } from '@/lib/interviews/store'
import { detail, handler, json, readJson } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

export const GET = handler(async () => json((await loadSessions()).map(summaryOf)))

export const POST = handler(async (req: Request) => {
  const input = parseNewSession(await readJson(req))
  if (typeof input === 'string') return detail(input, 400)
  return json(await startSession(input))
})
