/**
 * Web-server side of the live browser: find the worker's endpoint and forward
 * a request to it. Callers check first that the application is the user's.
 */
import { HttpError } from '@/lib/server/http'
import { kvGetSystem } from '@/lib/tasks/queue'
import type { ApplySession, SessionStatus } from '@/lib/types'

import { REMOTE_KV } from './remote-input'

/** While these run, the automation has the page: you can watch but not touch. */
const AUTOMATION_BUSY: SessionStatus[] = ['filling', 'submitting']
/** Nothing left to do in the browser. */
const FINISHED: SessionStatus[] = ['submitted', 'cancelled']

export function canWatch(s: ApplySession): boolean {
  return !FINISHED.includes(s.status)
}

export function canControl(s: ApplySession): string | null {
  if (FINISHED.includes(s.status)) return `This application is ${s.status}.`
  if (AUTOMATION_BUSY.includes(s.status)) return 'Wait a moment: the form is being worked on. You can take over when it stops.'
  return null
}

export async function remoteFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const where = (await kvGetSystem<{ port: number; token: string }>(REMOTE_KV).catch(() => null))?.value
  if (!where?.port || !where.token) throw new HttpError(503, 'The live browser isn’t available yet: the background worker is starting. Try again in a few seconds.')
  try {
    return await fetch(`http://127.0.0.1:${where.port}${path}`, {
      ...init,
      headers: { ...(init.headers ?? {}), 'x-remote-token': where.token },
      signal: AbortSignal.timeout(15_000),
      cache: 'no-store',
    })
  } catch {
    throw new HttpError(503, 'The live browser isn’t reachable: the background worker may be restarting. Try again in a few seconds.')
  }
}
