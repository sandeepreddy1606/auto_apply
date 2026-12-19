'use client'

/**
 * Overview: your search, triaged.
 *
 *   Brief          the one thing that matters most, said as a sentence, the
 *                  day's numbers in words, the next action, four figures
 *   Spotted        what your own data shows that's worth acting on (no AI call)
 *   Needs you      applications waiting on you, most at risk first
 *   Best matches   the top three, one tap from applying, then the next six
 *   Get set up     only until the basics are done
 *   Per day        new matches per day, last 30 days
 *   Match to offer matched → started → applied → heard back → interview → offer
 */
import { useEffect, useMemo, useState } from 'react'

import Monogram from '@/components/career/Monogram'
import { NEXT_STEP, ScorePill } from '@/components/career/ui'
import { AlertIcon, ArrowRightIcon, CheckIcon, ChevronRight, ClockIcon, PinIcon, SparkIcon, TargetIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { profileCompleteness } from '@/components/settings/shared'
import { useToast } from '@/components/Toast'
import { api } from '@/lib/api'
import { career } from '@/lib/career-api'
import type { TrackerRow } from '@/lib/career-api'
import { greeting, spotted, triage } from '@/lib/dashboard'
import type { CompanyJobsSummary, JobListItem, Settings } from '@/lib/types'

const DAY = 86_400_000

function ago(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = Date.now() - Date.parse(iso)
  if (d < 3_600_000) return `${Math.max(1, Math.round(d / 60_000))}m`
  if (d < DAY) return `${Math.round(d / 3_600_000)}h`
  return `${Math.round(d / DAY)}d`
}

/** "One application", "3 new jobs", "22 new matches". */
function count(n: number, noun: string, plural = `${noun}s`): string {
  const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
  return `${n < 10 ? words[n] : n} ${n === 1 ? noun : plural}`
}

/** Long posting titles shortened for a sentence. */
const short = (t: string, max = 44) => (t.length > max ? `${t.slice(0, max).replace(/[\s,;:–-]+\S*$/, '')}…` : t)

/** How each waiting status reads, and how loud. */
const RISK: Record<string, { label: string; tone: 'bad' | 'warn' | 'info' }> = {
  unconfirmed: { label: 'Unconfirmed', tone: 'bad' },
  blocked: { label: 'Sign-in needed', tone: 'warn' },
  needs_input: { label: 'Questions', tone: 'warn' },
  failed: { label: 'Stopped', tone: 'bad' },
  reviewing: { label: 'Ready to send', tone: 'info' },
  resume_ready: { label: 'Ready to fill', tone: 'info' },
}

const SPOT_ICON = { good: TargetIcon, warn: AlertIcon, info: SparkIcon } as const

export default function OverviewPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [summary, setSummary] = useState<CompanyJobsSummary | null>(null)
  const [sessions, setSessions] = useState<TrackerRow[] | null>(null)
  const [top, setTop] = useState<JobListItem[] | null>(null)
  const [recent, setRecent] = useState<JobListItem[]>([])
  const [settings, setSettings] = useState<Settings | null>(null)
  const [hasPdf, setHasPdf] = useState(false)
  const [starting, setStarting] = useState<number | null>(null)
  const [now, setNow] = useState<Date | null>(null)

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
      setNow(new Date())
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
  const queue = triage(s)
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
  const bestDay = days.reduce((b, d) => (d.n > b.n ? d : b), days[0])

  const pipeline: [string, number][] = [
    ['Matched', summary?.total_matched ?? 0],
    ['Started', s.filter((x) => x.status !== 'cancelled').length],
    ['Applied', submitted.length],
    ['Heard back', responded],
    ['Interview', interviews],
    ['Offer', submitted.filter((x) => x.stage === 'offer').length],
  ]
  const pipeMax = Math.max(1, ...pipeline.map(([, n]) => n))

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
  const loaded = sessions !== null && summary !== null && top !== null
  const newMatched = summary?.new_matched ?? 0
  const best = top?.[0]
  const firstName = (p?.full_name || '').trim().split(/\s+/)[0]

  const spots = loaded
    ? spotted({ sessions: s, top: top ?? [], perDay: days.map((d) => d.n), companies: summary?.companies ?? 0 })
    : []

  // The one thing that matters most right now, in words.
  const headline = !loaded
    ? ''
    : queue.length
      ? `${count(queue.length, 'application')} ${queue.length > 1 ? 'are' : 'is'} waiting on you.`
      : newMatched
        ? `${count(newMatched, 'new job')} ${newMatched > 1 ? 'match' : 'matches'} what you’re looking for.`
        : top?.length
          ? 'Nothing is waiting on you.'
          : 'No matching jobs yet.'

  const first = queue[0]
  return (
    <div className="ov wide">
      <section className="ov-top">
        <article className="hero ov-brief" aria-labelledby="ov-h">
          {!loaded ? (
            <div className="hero-skel" aria-hidden="true" />
          ) : (
            <>
              <h1 id="ov-h" className="hero-title ov-title">{headline}</h1>
              <p className="ov-say">
                {greeting(now?.getHours() ?? 9)}{firstName ? `, ${firstName}` : ''}.{' '}
                {first && (
                  <>The most urgent is <a className="ov-inline" href={`/apply/${first.id}`} onClick={(e) => { e.preventDefault(); navigate(`/apply/${first.id}`) }} title={first.job_title}>{short(first.job_title)} at {first.company_name}</a>: {(NEXT_STEP[first.status as keyof typeof NEXT_STEP] ?? '').toLowerCase()}.{' '}</>
                )}
                {newMatched > 0 && (
                  <>
                    <a className="ov-inline" href="/jobs" onClick={(e) => { e.preventDefault(); navigate('/jobs') }}>{count(newMatched, 'new match', 'new matches').toLowerCase()}</a> to look at
                    {best?.match_score != null ? <>, the best a <b>{best.match_score}</b> at {best.company_name}</> : null}.{' '}
                  </>
                )}
                {appliedWeek > 0
                  ? <>You’ve sent <b>{appliedWeek}</b> this week{responded ? <> and <b>{responded}</b> {responded === 1 ? 'company has' : 'companies have'} replied</> : null}.</>
                  : submitted.length > 0
                    ? <>Nothing sent this week yet.</>
                    : null}
              </p>
              <div className="hero-actions">
                {first ? (
                  <button className="btn hero-btn" onClick={() => navigate(`/apply/${first.id}`)}>Open {first.company_name}<ArrowRightIcon /></button>
                ) : best && !best.session_id ? (
                  <button className="btn hero-btn" disabled={starting === best.id} onClick={() => void startApply(best.id)}>
                    {starting === best.id && <span className="spin" />}Apply to your best match<ArrowRightIcon />
                  </button>
                ) : (
                  <button className="btn hero-btn" onClick={() => navigate('/jobs')}>Browse jobs<ArrowRightIcon /></button>
                )}
                <button className="hero-link" onClick={() => navigate('/tracker')}>All applications</button>
              </div>
              <div className="ov-figs">
                <button onClick={() => navigate('/jobs')}><span className="ovf-k">New matches</span><span className="ovf-v">{newMatched}</span></button>
                <button onClick={() => navigate('/tracker')}><span className="ovf-k">In progress</span><span className="ovf-v">{inProgress.length}</span></button>
                <button onClick={() => navigate('/tracker')}><span className="ovf-k">Sent this week</span><span className="ovf-v">{appliedWeek}<small>{submitted.length ? `${submitted.length} in all` : 'none yet'}</small></span></button>
                <button onClick={() => navigate('/tracker')}>
                  <span className="ovf-k">Heard back</span>
                  {submitted.length
                    ? <span className="ovf-v">{Math.round((responded / submitted.length) * 100)}<small>%</small></span>
                    : <span className="ovf-v">–<small>once you apply</small></span>}
                </button>
              </div>
            </>
          )}
        </article>

        <aside className="ov-spot" aria-labelledby="spot-h">
          <h2 id="spot-h">Spotted for you</h2>
          {!loaded ? (
            <div className="skeleton" style={{ height: 160 }} />
          ) : spots.length ? (
            <ul>
              {spots.map((x) => {
                const Icon = SPOT_ICON[x.tone]
                return (
                  <li key={x.id} className={x.tone}>
                    <span className="ov-spot-icon" aria-hidden="true"><Icon /></span>
                    <span className="ov-spot-body">
                      <span>{x.text}</span>
                      <button className="sec-link" onClick={() => navigate(x.to)}>{x.action}<ChevronRight /></button>
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="ov-calm"><CheckIcon /> Nothing stuck, nothing going stale. Everything is moving.</p>
          )}
        </aside>
      </section>

      <div className="ov-grid">
        <div className="ov-col">
          {queue.length > 0 && (
            <section className="sheet-sec" aria-labelledby="needs-h">
              <div className="sec-head">
                <h2 id="needs-h">Needs you</h2>
                <span className="sec-count">Most at risk first</span>
              </div>
              <ol className="ov-queue">
                {queue.slice(0, 6).map((x) => {
                  const r = RISK[x.status]
                  const waited = (Date.now() - Date.parse(x.updated_at)) / DAY
                  return (
                    <li key={x.id}>
                      <button onClick={() => navigate(`/apply/${x.id}`)}>
                        <Monogram name={x.company_name} />
                        <span className="ovq-body">
                          <span className="ovq-title">{x.job_title}</span>
                          <span className="ovq-sub">{x.company_name} · {NEXT_STEP[x.status as keyof typeof NEXT_STEP]}</span>
                        </span>
                        <span className="ovq-side">
                          <span className={`ovq-tag ${r.tone}`}>{r.label}</span>
                          <span className={`ovq-wait ${waited > 3 ? 'late' : ''}`}><ClockIcon />{ago(x.updated_at)}</span>
                        </span>
                        <ChevronRight />
                      </button>
                    </li>
                  )
                })}
              </ol>
              {queue.length > 6 && <button className="sec-link ov-more" onClick={() => navigate('/tracker')}>{queue.length - 6} more in Applications <ChevronRight /></button>}
            </section>
          )}

          {top && top.length > 0 && (
            <section className="sheet-sec" aria-labelledby="best-h">
              <div className="sec-head">
                <h2 id="best-h">Best matches</h2>
                <button className="sec-link" onClick={() => navigate('/jobs')}>All jobs <ChevronRight /></button>
              </div>
              <div className="ov-picks">
                {top.slice(0, 3).map((j) => (
                  <article key={j.id} className="ov-pick">
                    <ScorePill score={j.match_score} breakdown={j.match_breakdown} size="lg" />
                    <button className="ov-pick-body" onClick={() => navigate(`/jobs/${j.id}`)}>
                      <span className="ov-pick-title">{j.title}</span>
                      <span className="meta">
                        <span className="strong">{j.company_name}</span>
                        {j.location && <span><PinIcon />{j.location.split(',')[0]}</span>}
                        {j.match_breakdown?.experience_range && <span>{j.match_breakdown.experience_range.replace(' y', ' years')}</span>}
                        <span><ClockIcon />{ago(j.posted_at || j.first_seen_at)} ago</span>
                      </span>
                      {j.match_breakdown && j.match_breakdown.skills_have.length > 0 && (
                        <span className="ov-why">
                          {j.match_breakdown.skills_have.slice(0, 4).map((k) => <span key={k} className="ov-skill have">{k}</span>)}
                          {j.match_breakdown.skills_missing.slice(0, 2).map((k) => <span key={k} className="ov-skill miss" title="Asked for, not on your resume">{k}</span>)}
                        </span>
                      )}
                    </button>
                    <div className="ov-pick-act">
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

        <div className="ov-col">
          {steps.length > 0 && doneSteps < steps.length && (
            <section className="ov-card" aria-labelledby="setup-h">
              <div className="sec-head">
                <h2 id="setup-h">Get set up</h2>
                <span className="sec-count">{doneSteps} of {steps.length}</span>
              </div>
              <div className="ov-progress" aria-hidden="true"><i style={{ width: `${(doneSteps / steps.length) * 100}%` }} /></div>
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
            <section className="ov-card" aria-labelledby="perday-h">
              <div className="sec-head">
                <h2 id="perday-h">New matches per day</h2>
                <span className="sec-count">{total30} in 30 days</span>
              </div>
              <p className="ov-note">Busiest day: <b>{bestDay.n}</b> on {bestDay.label}.</p>
              <div className="bars ov-bars" role="group" aria-label={`New matching jobs per day over the last 30 days, ${total30} in total`}>
                {days.map((d, i) => (
                  <div
                    key={d.key}
                    className={`bar-col ${d.n ? '' : 'zero'} ${i === days.length - 1 ? 'today' : ''}`}
                    tabIndex={d.n ? 0 : -1}
                    aria-label={`${d.label}: ${d.n} new`}
                    style={{ '--i': i } as React.CSSProperties}
                  >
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
            <section className="ov-card" aria-labelledby="funnel-h">
              <div className="sec-head">
                <h2 id="funnel-h">From match to offer</h2>
                <span className="sec-count">{Math.round((responded / submitted.length) * 100)}% heard back</span>
              </div>
              <div className="pipeline ov-funnel">
                {pipeline.map(([label, n], i) => (
                  <div className="pipe-row" key={label} title={i ? `${label}: ${n} (${pipeline[i - 1][1] ? Math.round((n / pipeline[i - 1][1]) * 100) : 0}% of ${pipeline[i - 1][0].toLowerCase()})` : `${label}: ${n}`}>
                    <span className="p-label">{label}</span>
                    <span className="pipe-track"><i style={{ width: `${n ? Math.max(1.5, (n / pipeMax) * 100) : 0}%` }} /></span>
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
