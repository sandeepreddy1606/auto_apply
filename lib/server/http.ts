/**
 * Shared helpers for the API route handlers: FastAPI-compatible JSON error
 * shapes, body parsing, and field whitelisting.
 *
 * The client (and the browser extension) read `{ "detail": "..." }` on failure,
 * exactly as FastAPI emitted — keep that shape.
 */
import { NextResponse } from 'next/server'

export class HttpError extends Error {
  status: number
  /** A machine-readable reason the client can act on (e.g. "time_up"), besides the message. */
  code?: string

  constructor(status: number, message: string, code?: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    if (code) this.code = code
  }
}

export const json = <T>(data: T, status = 200): NextResponse =>
  NextResponse.json(data, { status })

export const detail = (message: string, status: number, code?: string): NextResponse =>
  NextResponse.json(code ? { detail: message, code } : { detail: message }, { status })

/**
 * Wrap a handler so thrown errors become the JSON error shape instead of an
 * opaque 500 page, and so it runs as the signed-in user: every data function
 * it calls is scoped to them (lib/server/tenant.ts). The proxy has already
 * refused requests without a session, except the public routes.
 */
export function handler<A extends unknown[]>(
  fn: (...args: A) => Promise<Response>,
): (...args: A) => Promise<Response> {
  return async (...args: A) => {
    try {
      const req = args[0]
      if (req instanceof Request) {
        const { sessionFromRequest } = await import('./auth')
        const s = await sessionFromRequest(req)
        if (s) {
          const { runAs } = await import('./tenant')
          return await runAs(s.user.id, () => fn(...args))
        }
      }
      return await fn(...args)
    } catch (e) {
      if (e instanceof HttpError) return detail(e.message, e.status, e.code)
      if ((e as Error)?.name === 'NoUserError') return detail('Please sign in.', 401)
      console.error('[autoapply.api] unhandled error:', e)
      const message = e instanceof Error ? e.message : 'Internal server error'
      return detail(message, 500)
    }
  }
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    const text = await req.text()
    if (!text.trim()) return {} as T
    return JSON.parse(text) as T
  } catch {
    throw new HttpError(400, 'Request body must be valid JSON.')
  }
}

/**
 * Copy only the listed keys, dropping null/undefined — the equivalent of
 * FastAPI's Pydantic model plus `if v is not None`.
 *
 * This is also a security boundary: updateApplication interpolates its keys
 * straight into `SET <col> = ?`, so keys must never come from raw user input.
 */
export function pick<T extends Record<string, unknown>>(
  body: Record<string, unknown>,
  allowed: readonly string[],
): T {
  const out: Record<string, unknown> = {}
  for (const key of allowed) {
    const v = body[key]
    if (v !== null && v !== undefined) out[key] = v
  }
  return out as T
}

/** Parse a positive integer route param, or throw a 404 like the original did. */
export function intParam(value: string, what = 'id'): number {
  const n = Number(value)
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(404, `Invalid ${what}.`)
  return n
}

export const asString = (v: unknown): string => (typeof v === 'string' ? v : '')

/** Server administration (installs, the server's browser, AI settings): owner only. */
export async function requireOwner(): Promise<void> {
  const { isOwner } = await import('./tenant')
  if (!isOwner()) throw new HttpError(403, 'Only the account owner can do this.')
}
