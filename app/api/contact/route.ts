import { clientMeta } from '@/lib/server/auth'
import { cleanContact, contactEmail, contactRateLimited, saveContact } from '@/lib/server/contact'
import { HttpError, handler, json, readJson } from '@/lib/server/http'
import { sendEmail } from '@/lib/server/mailer'
import { loadOwner } from '@/lib/server/settings'

export const dynamic = 'force-dynamic'

/**
 * The landing page's "For companies" form. Public (no account), so it is
 * limited per address and has a hidden field bots fill in. Saved for the
 * owner, and emailed to them when SMTP is set up (a failed email never loses
 * the enquiry).
 */
export const POST = handler(async (req: Request) => {
  const b = await readJson<Record<string, unknown>>(req)
  // The hidden "website" field: people never see it, simple bots fill it in.
  if (typeof b.website === 'string' && b.website.trim()) return json({ ok: true })
  const meta = clientMeta(req)
  if (contactRateLimited(meta.ip ?? null)) {
    throw new HttpError(429, 'You’ve sent a few already today. We’ll reply to those first.')
  }
  const input = cleanContact(b)
  await saveContact(input, meta)
  const smtp = loadOwner().smtp
  if (smtp.host && smtp.username && smtp.password) {
    const { subject, body } = contactEmail(input)
    sendEmail(smtp, smtp.username, subject, body).catch((e) => console.error('[kadamly.contact] email failed:', e))
  }
  return json({ ok: true })
})
