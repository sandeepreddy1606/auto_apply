'use client'

/**
 * Overview: what changed, what needs you, and how the search is going.
 *
 *   Headline        the one thing that matters most right now, as a sentence
 *   Tally           new matches, in progress, applied, interviews, companies: one line
 *   Waiting on you  applications stopped on an answer, a sign-in or a decision
 *   Best matches    the top three, one tap from applying, then the next six
 *   Get set up      only until the basics are done
 *   Per day         jobs found per day, last 30 days (only once there are some)
 *   Match to offer  found → started → applied → heard back → interview → offer
 */
import { useEffect, useMemo, useState } from 'react'

import { NEXT_STEP, ScorePill } from '@/components/career/ui'
import { ArrowRightIcon, CheckIcon, ChevronRight, ClockIcon, PinIcon } from '@/components/Icons'
import { useToast } from '@/components/Toast'
import { useNavigate } from '@/components/Navigation'
import { profileCompleteness } from '@/components/settings/shared'
import { api } from '@/lib/api'
import { career } from '@/lib/career-api'
import type { TrackerRow } from '@/lib/career-api'
import type { CompanyJobsSummary, JobListItem, Settings } from '@/lib/types'
import Monogram from '@/components/career/Monogram'

const DAY = 86_400_000

function ago(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = Date.now() - Date.parse(iso)
  if (d < 3_600_000) return `${Math.max(1, Math.round(d / 60_000))}m`
  if (d < DAY) return `${Math.round(d / 3_600_000)}h`
  return `${Math.round(d / DAY)}d`
}

/** "One application", "3 new jobs". */
function count(n: number, noun: string): string {
  const words = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
  return `${n < 10 ? words[n] : n} ${noun}${n === 1 ? '' : 's'}`
}

/** Applications that wait on you, with the next step (same wording as Applications). */
const TONE: Record<string, 'bad' | 'warn' | 'info'> = {
  needs_input: 'warn',
  blocked: 'warn',
  unconfirmed: 'bad',
  reviewing: 'info',
  failed: 'bad',
  resume_ready: 'info',
}

export default function HomePage() {
  const navigate = useNavigate()
  const [summary, setSummary] = useState<CompanyJobsSummary | null>(null)
  const [sessions, setSessions] = useState<TrackerRow[] | null>(null)
  const [top, setTop] = useState<JobListItem[] | null>(null)
  const [recent, setRecent] = useState<JobListItem[]>([])
  const [settings, setSettings] = useState<Settings | null>(null)
  const [hasPdf, setHasPdf] = useState(false)
  const [starting, setStarting] = useState<number | null>(null)
  const toast = useToast()

  // One tap from the shortlist straight into an application.
  const startApply = async (jobId: number) => {
    setStarting(jobId)
    try {
      const r = await career.startApply(jobId)
      for (const w of r.warnings) toast(w, 'info')
      navigate(`/apply/${r.session_id}`)
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setStarting(null)
    }
  }

  useEffect(() => {
    let alive = true
    const load = async () => {
      const [cj, ss, tp, rc, se] = await Promise.all([
        api.companyJobsSummary().catch(() => null),
        career.sessions().catch(() => null),
        career.jobs({ view: 'relevant', sort: 'score', limit: 9 }).catch(() => null),
        career.jobs({ view: 'relevant', sort: 'newest', limit: 300 }).catch(() => null),
        api.getSettings().catch(() => null),
      ])
      if (!alive) return
      setSummary(cj)
      setSessions(ss ?? [])
      setTop(tp?.items ?? [])
      setRecent(rc?.items ?? [])
      setSettings(se)
      setHasPdf(Boolean(se?.resumes?.some((r) => /\.pdf$/i.test(r.stored))))
    }
    void load()
    const t = setInterval(load, 15000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [])

  const s = sessions ?? []
  const submitted = s.filter((x) => x.status === 'submitted')
  const inProgress = s.filter((x) => !['submitted', 'cancelled'].includes(x.status))
  const attention = s.filter((x) => x.status in TONE).slice(0, 6)
  const appliedTotal = submitted.length
  const appliedWeek = submitted.filter((x) => x.submitted_at && Date.now() - Date.parse(x.submitted_at) < 7 * DAY).length
  const responded = submitted.filter((x) => x.stage && ['screening', 'interview', 'offer'].includes(x.stage)).length
  const interviews = submitted.filter((x) => x.stage && ['interview', 'offer'].includes(x.stage)).length

  // New matches per day, last 30 days.
  const days = useMemo(() => {
    const out: { key: string; label: string; n: number }[] = []
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today.getTime() - i * DAY)
      out.push({ key: d.toDateString(), label: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), n: 0 })
    }
    const idx = new Map(out.map((d, i) => [d.key, i]))
    for (const j of recent) {
      const t = new Date(j.first_seen_at)
      t.setHours(0, 0, 0, 0)
      const i = idx.get(t.toDateString())
      if (i !== undefined) out[i].n++
    }
    return out
  }, [recent])
  const maxDay = Math.max(1, ...days.map((d) => d.n))
  const total30 = days.reduce((a, d) => a + d.n, 0)

  const pipeline: [string, number][] = [
    ['Matched', summary?.total_matched ?? 0],
    ['Started', s.filter((x) => x.status !== 'cancelled').length],
    ['Applied', submitted.length],
    ['Heard back', responded],
    ['Interview', interviews],
    ['Offer', submitted.filter((x) => x.stage === 'offer').length],
  ]
  const pipeMax = Math.max(1, ...pipeline.map(([, n]) => n))
  const RAMP = ['var(--viz-ramp-5)', 'var(--viz-ramp-4)', 'var(--viz-ramp-3)', 'var(--viz-ramp-2)', 'var(--viz-ramp-1)', 'var(--viz-ramp-1)']

  const p = settings?.profile
  const { filled, total } = profileCompleteness(p || {})
  const steps: { done: boolean; title: string; sub: string; to: string }[] = settings
    ? [
        { done: !!settings.job_prefs?.target_roles?.length, title: 'Choose your target roles', sub: 'Only matching titles count as relevant', to: '/settings/preferences' },
        { done: (summary?.companies ?? 0) > 0, title: 'Watch a company’s career page', sub: 'Amazon, Google, Microsoft or any ATS board', to: '/companies' },
        { done: hasPdf, title: 'Upload your resume PDF', sub: 'Lets you apply before installing LaTeX', to: '/settings/resumes' },
        { done: filled >= Math.min(total, 12), title: 'Complete your profile', sub: `${filled} of ${total} fields, used to fill forms`, to: '/settings/profile' },
      ]
    : []
  const doneSteps = steps.filter((x) => x.done).length
  const loaded = sessions !== null && summary !== null
  const newMatched = summary?.new_matched ?? 0

  // The page opens with the one thing that matters most right now, in words.
  const headline = !loaded
    ? ''
    : attention.length
      ? `${count(attention.length, 'application')} ${attention.length > 1 ? 'are' : 'is'} waiting on you.`
      : newMatched
        ? `${count(newMatched, 'new job')} ${newMatched > 1 ? 'match' : 'matches'} what you’re looking for.`
        : top?.length
          ? 'Nothing is waiting on you.'
          : 'No matching jobs yet.'

  return (
    <div className="dash wide">
      <header className="today">
        <h1 className="today-title">{headline || ' '}</h1>
        {loaded && (
          <p className="tally">
            <button onClick={() => navigate('/jobs')}><b>{newMatched}</b> new {newMatched === 1 ? 'match' : 'matches'}</button>
            <button onClick={() => navigate('/tracker')}><b>{inProgress.length}</b> in progress</button>
            <button onClick={() => navigate('/tracker')}>
              <b>{appliedTotal}</b> applied{appliedWeek > 0 ? `, ${appliedWeek} this week` : ''}
            </button>
            {submitted.length > 0 && (
              <button onClick={() => navigate('/tracker')}><b>{interviews}</b> {interviews === 1 ? 'interview' : 'interviews'}</button>
            )}
            <button onClick={() => navigate('/companies')}><b>{summary?.companies ?? 0}</b> {(summary?.companies ?? 0) === 1 ? 'company' : 'companies'} watched</button>
          </p>
        )}
      </header>

      <div className="dash-grid">
        <div className="dash-col">
          {attention.length > 0 && (
            <section className="sheet-sec">
              <div className="sec-head">
                <h2>Waiting on you</h2>
                <button className="sec-link" onClick={() => navigate('/tracker')}>All applications <ChevronRight /></button>
              </div>
              <div className="attn">
                {attention.map((x) => {
                  const tone = TONE[x.status]
                  return (
                    <button key={x.id} className="attn-row" onClick={() => navigate(`/apply/${x.id}`)}>
                      <Monogram name={x.company_name} />
                      <span className="at-body">
                        <span className="at-title">{x.job_title}</span>
                        <span className="at-sub">{x.company_name}, updated {ago(x.updated_at)} ago</span>
                      </span>
                      <span className={`at-step ${tone}`}>{NEXT_STEP[x.status] ?? ''}</span>
                      <ChevronRight />
                    </button>
                  )
                })}
              </div>
            </section>
          )}

        {top && top.length > 0 && (
          <section className="sheet-sec" aria-label="Best matches">
            <div className="sec-head">
              <h2>Best matches</h2>
              <button className="sec-link" onClick={() => navigate('/jobs')}>All jobs <ChevronRight /></button>
            </div>
            <div className="shortlist">
            {top.slice(0, 3).map((j) => (
              <article key={j.id} className="pick">
                <ScorePill score={j.match_score} breakdown={j.match_breakdown} size="lg" />
                <button className="pick-body" onClick={() => navigate(`/jobs/${j.id}`)}>
                  <span className="pick-title">{j.title}</span>
                  <span className="meta">
                    <span className="strong">{j.company_name}</span>
                    {j.location && <span><PinIcon />{j.location.split(',')[0]}</span>}
                    {j.match_breakdown?.experience_range && <span>{j.match_breakdown.experience_range.replace(' y', ' years')}</span>}
                    <span><ClockIcon />{ago(j.posted_at || j.first_seen_at)} ago</span>
                  </span>
                  {j.match_breakdown && j.match_breakdown.skills_have.length > 0 && (
                    <span className="pick-why">You have {j.match_breakdown.skills_have.slice(0, 4).map((k, i) => <span key={k}>{i ? ' ' : ''}<span className="mark soft">{k}</span></span>)}</span>
                  )}
                </button>
                <div className="pick-actions">
                  {j.session_id ? (
                    <button className="btn" onClick={() => navigate(`/apply/${j.session_id}`)}>Continue</button>
                  ) : (
                    <button className="btn primary" disabled={starting === j.id} onClick={() => void startApply(j.id)}>
                      {starting === j.id && <span className="spin" />} Apply
                    </button>
                  )}
                </div>
              </article>
            ))}
            {top.slice(3).map((j) => (
              <button key={j.id} className="match-row" onClick={() => navigate(`/jobs/${j.id}`)}>
                <ScorePill score={j.match_score} breakdown={j.match_breakdown} size="sm" />
                <span style={{ minWidth: 0 }}>
                  <span className="mr-title">{j.title}</span>
                  <span className="mr-sub">{j.company_name}{j.location ? `, ${j.location.split(',')[0]}` : ''}</span>
                </span>
                <span className="mr-time">{ago(j.posted_at || j.first_seen_at)}</span>
              </button>
            ))}
            </div>
          </section>
        )}

        {top === null && <div className="skeleton" style={{ height: 180 }} />}
        {top !== null && top.length === 0 && (
          <section className="sheet-sec">
            <div className="sec-head"><h2>Best matches</h2></div>
            <div className="first-steps">
              <p>
                Jobs show up here once you’ve said which roles you want and picked a few companies to watch.
                Their career pages are read every few hours, and only openings that fit your roles and resume are kept.
              </p>
              <div className="row-actions">
                <button className="btn primary" onClick={() => navigate('/jobs')}>Choose roles</button>
                <button className="btn" onClick={() => navigate('/companies')}>Pick companies</button>
              </div>
            </div>
          </section>
        )}
        </div>

        <div className="dash-col">
          {steps.length > 0 && doneSteps < steps.length && (
            <section className="sheet-sec">
              <div className="sec-head">
                <h2>Get set up</h2>
                <span className="sec-count">{doneSteps} of {steps.length}</span>
              </div>
              <div className="setup-list">
                {steps.map((st) => (
                  <button key={st.title} className={`setup-step ${st.done ? 'done' : ''}`} onClick={() => navigate(st.to)}>
                    <span className={`ck ${st.done ? 'done' : ''}`}>{st.done && <CheckIcon />}</span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <div className="ss-title">{st.title}</div>
                      {!st.done && <div className="ss-sub">{st.sub}</div>}
                    </span>
                    {!st.done && <ArrowRightIcon style={{ width: 15, height: 15, color: 'var(--dim-2)' }} />}
                  </button>
                ))}
              </div>
            </section>
          )}

          {total30 > 0 && (
          <section className="sheet-sec">
            <div className="sec-head">
              <h2>New matches per day</h2>
              <span className="sec-count">{total30} in 30 days</span>
            </div>
            <div className="bars" role="img" aria-label={`New matching jobs per day over the last 30 days, ${total30} in total`}>
              {days.map((d) => (
                <div key={d.key} className={`bar-col ${d.n ? '' : 'zero'}`}>
                  <i style={{ height: `${d.n ? Math.max(4, (d.n / maxDay) * 100) : 2}%` }} />
                  <span className="tip"><b>{d.n}</b> new on {d.label}</span>
                </div>
              ))}
            </div>
            <div className="bars-base" />
            <div className="bars-axis"><span>{days[0]?.label}</span><span>{days[14]?.label}</span><span>Today</span></div>
            <table className="sr-only">
              <caption>New matching jobs per day</caption>
              <tbody>{days.filter((d) => d.n).map((d) => <tr key={d.key}><th>{d.label}</th><td>{d.n}</td></tr>)}</tbody>
            </table>
          </section>
          )}

          {submitted.length > 0 && (
          <section className="sheet-sec">
            <div className="sec-head">
              <h2>From match to offer</h2>
              <span className="sec-count">{Math.round((responded / submitted.length) * 100)}% heard back</span>
            </div>
            <div className="pipeline">
              {pipeline.map(([label, n], i) => (
                <div className="pipe-row" key={label}>
                  <span className="p-label">{label}</span>
                  <span className="pipe-track"><i style={{ width: `${n ? Math.max(1.5, (n / pipeMax) * 100) : 0}%`, background: RAMP[i] }} /></span>
                  <span className="p-n">{n}</span>
                </div>
              ))}
            </div>
          </section>
          )}
        </div>
      </div>
    </div>
  )
}
