/**
 * Mock interviews: the history list (filtered, sorted and paged on the
 * server), or set up a new one. Setting up is instant: the opening is
 * prepared during the device check.
 *
 *   GET  ?page&size&kind&status&from&to&q&sort  →  { items, total, page, size }
 *   POST { kind, topic, level, minutes, role, mode, style, resume, jobId, focus }
 */
import { KINDS, parseHistoryQuery, parseNewSession } from '@/lib/interviews'
import { createSession, listHistory } from '@/lib/interviews/store'
import { detail, handler, json, readJson } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

export const GET = handler(async (req: Request) => json(await listHistory(parseHistoryQuery(new URL(req.url).searchParams, Object.keys(KINDS)))))

export const POST = handler(async (req: Request) => {
  const input = parseNewSession(await readJson(req))
  if (typeof input === 'string') return detail(input, 400)
  return json(await createSession(input))
})
