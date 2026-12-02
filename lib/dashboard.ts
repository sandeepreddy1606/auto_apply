/**
 * The Overview's judgement calls, kept pure so they can be tested:
 *
 *   triage()   applications that wait on you, most at risk first (not newest first)
 *   spotted()  things worth knowing, found in your own data without an AI call:
 *              an interview to practise for, stalled applications, strong
 *              matches going stale, a skill your best matches keep asking for,
 *              silent applications, a quiet feed
 */

export interface TriageInput {
  id: number
  status: string
  updated_at: string
  job_title: string
  company_name: string
}

/**
 * How much is at risk, highest first:
 *  unconfirmed  you don't know whether it was sent
 *  blocked      the site's page closes after a while; your sign-in is needed now
 *  needs_input  questions only you can answer
 *  failed       it stopped and needs a retry
 *  reviewing    filled; one look and it can go
 *  resume_ready ready to fill
 */
export const URGENCY: Record<string, number> = { unconfirmed: 0, blocked: 1, needs_input: 2, failed: 3, reviewing: 4, resume_ready: 5 }

export function triage<T extends TriageInput>(rows: T[]): T[] {
  return rows
    .filter((r) => r.status in URGENCY)
    .sort((a, b) => URGENCY[a.status] - URGENCY[b.status] || Date.parse(a.updated_at) - Date.parse(b.updated_at))
}

export interface SpotInput {
  sessions: { id: number; job_id: number; status: string; stage: string | null; updated_at: string; submitted_at: string | null; company_name: string; job_title: string }[]
  top: { id: number; title: string; company_name: string; match_score: number | null; posted_at: string | null; first_seen_at: string; session_id: number | null; match_breakdown: { skills_missing: string[] } | null }[]
  /** New matches per day, oldest first. */
  perDay: number[]
  companies: number
}

export interface Spot {
  id: string
  tone: 'good' | 'warn' | 'info'
  text: string
  action: string
  to: string
}

const DAY = 86_400_000
const days = (iso: string | null, now: number) => (iso ? (now - Date.parse(iso)) / DAY : 0)

export function spotted(d: SpotInput, now = Date.now()): Spot[] {
  const out: Spot[] = []

  const interview = d.sessions.find((s) => s.status === 'submitted' && s.stage === 'interview')
  if (interview) {
    out.push({
      id: 'interview', tone: 'good',
      text: `${interview.company_name} moved you to interviews for ${interview.job_title}. A mock round on that job description is the best use of your next half hour.`,
      action: 'Practise for it', to: `/interviews?job=${interview.job_id}`,
    })
  }

  const open = d.sessions.filter((s) => !['submitted', 'cancelled'].includes(s.status))
  const stalled = open.filter((s) => days(s.updated_at, now) > 3)
  if (stalled.length) {
    const oldest = Math.floor(Math.max(...stalled.map((s) => days(s.updated_at, now))))
    out.push({
      id: 'stalled', tone: 'warn',
      text: stalled.length === 1
        ? `Your application to ${stalled[0].company_name} hasn’t moved in ${oldest} days. Finish it or cancel it before the posting closes.`
        : `${stalled.length} applications haven’t moved in over 3 days, the oldest for ${oldest} days. Finish or cancel them before the postings close.`,
      action: 'See them', to: '/tracker',
    })
  }

  const ageing = d.top.filter((j) => (j.match_score ?? 0) >= 80 && !j.session_id && days(j.posted_at || j.first_seen_at, now) >= 14)
  if (ageing.length) {
    out.push({
      id: 'ageing', tone: 'warn',
      text: ageing.length === 1
        ? `${ageing[0].title} at ${ageing[0].company_name} scores ${ageing[0].match_score} and was posted ${Math.floor(days(ageing[0].posted_at || ageing[0].first_seen_at, now))} days ago. Older postings fill first.`
        : `${ageing.length} of your strongest matches (80 and up) were posted over two weeks ago and you haven’t applied. Older postings fill first.`,
      action: ageing.length === 1 ? 'Open it' : 'Review them', to: ageing.length === 1 ? `/jobs/${ageing[0].id}` : '/jobs',
    })
  }

  // A skill most of your best matches ask for that your resume doesn't show.
  const missing = new Map<string, number>()
  for (const j of d.top) for (const k of new Set(j.match_breakdown?.skills_missing ?? [])) missing.set(k, (missing.get(k) ?? 0) + 1)
  const [gap, n] = [...missing.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? ['', 0]
  if (gap && n >= 3 && n >= Math.ceil(d.top.length / 3)) {
    out.push({
      id: 'gap', tone: 'info',
      text: `${gap} comes up in ${n} of your ${d.top.length} best matches and isn’t on your resume. If you’ve used it, adding it lifts those scores.`,
      action: 'Edit skills', to: '/settings/resume?tab=skills',
    })
  }

  const silent = d.sessions.filter((s) => s.status === 'submitted' && (!s.stage || s.stage === 'applied') && days(s.submitted_at, now) > 21)
  if (silent.length) {
    out.push({
      id: 'silent', tone: 'info',
      text: `${silent.length} application${silent.length === 1 ? '' : 's'} sent over three weeks ago ${silent.length === 1 ? 'hasn’t' : 'haven’t'} heard back. Marking ${silent.length === 1 ? 'it' : 'them'} as ghosted keeps your numbers honest.`,
      action: 'Update', to: '/tracker',
    })
  }

  const last3 = d.perDay.slice(-3).reduce((a, x) => a + x, 0)
  if (d.companies > 0 && d.perDay.length >= 3 && last3 === 0) {
    out.push({
      id: 'quiet', tone: 'info',
      text: 'No new matches in three days. Watching a few more companies widens the funnel.',
      action: 'Add companies', to: '/companies',
    })
  }
  return out.slice(0, 4)
}

/** "Good morning", by the hour. */
export function greeting(h: number): string {
  return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}
