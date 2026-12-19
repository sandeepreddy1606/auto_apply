/**
 * Enquiries from companies, sent from the landing page's "For companies" form.
 *
 * Anyone may send one (no account needed), so the input is checked strictly,
 * each address is limited to a few a day, and a hidden "website" field
 * catches simple bots. The owner reads them in Settings → Company enquiries,
 * and gets an email for each one when SMTP is set up.
 */
import { sql } from './db'
import { isValidEmail } from './auth'
import { HttpError } from './http'

export const TOPICS = [
  { id: 'screening', label: 'AI screening interviews' },
  { id: 'hiring', label: 'Hiring from Kadamly users' },
  { id: 'training', label: 'Campus and team training' },
  { id: 'custom', label: 'Custom interview rounds' },
] as const
export type TopicId = (typeof TOPICS)[number]['id']

export const SIZES = ['1–50', '51–200', '201–1,000', '1,000+'] as const

export interface ContactInput {
  name: string
  email: string
  company: string
  role: string
  topics: TopicId[]
  size: string
  message: string
}

export interface ContactRequest extends ContactInput {
  id: number
  created_at: string
  handled_at: string | null
}

const clip = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')

/** Check what the form sent. Throws a 400 that names the field to fix. */
export function cleanContact(b: Record<string, unknown>): ContactInput {
  const name = clip(b.name, 80)
  const email = clip(b.email, 254).toLowerCase()
  const company = clip(b.company, 120)
  const role = clip(b.role, 80)
  const size = SIZES.includes(b.size as (typeof SIZES)[number]) ? String(b.size) : ''
  const topics = Array.isArray(b.topics)
    ? [...new Set(b.topics.filter((t): t is TopicId => TOPICS.some((x) => x.id === t)))]
    : []
  const message = typeof b.message === 'string' ? b.message.trim().slice(0, 2000) : ''
  if (!name) throw new HttpError(400, 'Tell us your name.')
  if (!isValidEmail(email)) throw new HttpError(400, 'Enter a work email we can reply to.')
  if (!company) throw new HttpError(400, 'Tell us your company.')
  if (!topics.length) throw new HttpError(400, 'Pick at least one thing you’d like to talk about.')
  return { name, email, company, role, topics, size, message }
}

// ---- a few per address per day, kept in memory ----
const DAY_MS = 24 * 3600 * 1000
const PER_DAY = 5
const g = globalThis as unknown as { __aaContactHits?: Map<string, number[]> }
const hits = (g.__aaContactHits ??= new Map<string, number[]>())

export function contactRateLimited(ip: string | null): boolean {
  const key = ip || 'unknown'
  const now = Date.now()
  const list = (hits.get(key) ?? []).filter((t) => now - t < DAY_MS)
  if (list.length >= PER_DAY) {
    hits.set(key, list)
    return true
  }
  list.push(now)
  hits.set(key, list)
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < DAY_MS)) hits.delete(k)
  return false
}

/** Test helper. */
export function _resetContactLimits(): void {
  hits.clear()
}

export async function saveContact(input: ContactInput, meta: { ip?: string | null; userAgent?: string | null } = {}): Promise<number> {
  return sql.insert(
    `INSERT INTO contact_requests (name, email, company, role, topics, size, message, ip, user_agent, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.name, input.email, input.company, input.role, JSON.stringify(input.topics), input.size, input.message,
      (meta.ip || '').slice(0, 64) || null, (meta.userAgent || '').slice(0, 300) || null, sql.nowIso(),
    ],
  )
}

function toRequest(r: Record<string, unknown>): ContactRequest {
  let topics: TopicId[] = []
  try {
    topics = JSON.parse(String(r.topics ?? '[]'))
  } catch {
    /* keep empty */
  }
  return {
    id: Number(r.id),
    name: String(r.name),
    email: String(r.email),
    company: String(r.company),
    role: String(r.role ?? ''),
    topics,
    size: String(r.size ?? ''),
    message: String(r.message ?? ''),
    created_at: String(r.created_at),
    handled_at: (r.handled_at as string | null) ?? null,
  }
}

export async function listContacts(): Promise<ContactRequest[]> {
  return (await sql.all('SELECT * FROM contact_requests ORDER BY id DESC LIMIT 500')).map(toRequest)
}

export async function setContactHandled(id: number, handled: boolean): Promise<boolean> {
  return (await sql.run('UPDATE contact_requests SET handled_at = ? WHERE id = ?', [handled ? sql.nowIso() : null, id])) > 0
}

/** The email the owner gets for each enquiry. */
export function contactEmail(c: ContactInput): { subject: string; body: string } {
  const wants = c.topics.map((t) => TOPICS.find((x) => x.id === t)?.label ?? t).join(', ')
  return {
    subject: `Kadamly enquiry from ${c.company}: ${wants}`,
    body: [
      `${c.name}${c.role ? `, ${c.role}` : ''} at ${c.company}${c.size ? ` (${c.size} people)` : ''} wrote in from the landing page.`,
      '',
      `Interested in: ${wants}`,
      `Reply to: ${c.email}`,
      '',
      c.message || '(No message.)',
      '',
      'All enquiries are in Settings → Company enquiries.',
    ].join('\n'),
  }
}
