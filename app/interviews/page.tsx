'use client'

/**
 * Interviews dashboard.
 *
 *   Header        1:1 Interview (coming soon) · AI Interview (→ setup)
 *   Carry on      the interview you left open, if any
 *   Popular       three rounds (coding, behavioral, resume deep-dive) · View all
 *   Progress      recent scores per round
 *   Past          your interviews: search, round, status, date, sort, pages.
 *                 Filtering, sorting and paging happen on the server; the
 *                 filters live in the address bar so Back and sharing work.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import { fmtDate, KIND_ICON, KindCard, StatusBadge, VerdictPill } from '@/components/interviews/parts'
import { ArrowRightIcon, ChevronLeft, ChevronRight, SearchIcon, XIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { useToast } from '@/components/Toast'
import { request } from '@/lib/api'
import { KINDS, PAGE_SIZES, POPULAR, STATUS_LABEL, STATUSES } from '@/lib/interviews'
import type { InterviewKind, SessionStatus, SessionSummary } from '@/lib/interviews'

type Page = { items: SessionSummary[]; total: number; page: number; size: number }
type Summary = {
  progress: { kind: InterviewKind; scores: number[]; average: number; count: number }[]
  open: SessionSummary | null
  total: number
  allowance?: { limit: number; used: number }
  waitlist?: boolean
}
type Range = 'any' | '7' | '30' | 'custom'

interface Filters { q: string; kind: string; status: string; range: Range; from: string; to: string; sort: string; page: number; size: number }
const EMPTY: Filters = { q: '', kind: '', status: '', range: 'any', from: '', to: '', sort: 'newest', page: 1, size: 10 }

const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function fromUrl(): Filters {
  const p = new URLSearchParams(window.location.search)
  const range = (['any', '7', '30', 'custom'].includes(p.get('range') ?? '') ? p.get('range') : p.get('from') ? 'custom' : 'any') as Range
  return {
    q: p.get('q') ?? '', kind: p.get('kind') ?? '', status: p.get('status') ?? '', range,
    from: p.get('from') ?? '', to: p.get('to') ?? '', sort: p.get('sort') ?? 'newest',
    page: Math.max(1, Number(p.get('page')) || 1), size: PAGE_SIZES.includes(Number(p.get('size'))) ? Number(p.get('size')) : 10,
  }
}

/** The query the API understands (date ranges turned into from/to days). */
function apiQuery(f: Filters): string {
  const p = new URLSearchParams()
  if (f.q.trim()) p.set('q', f.q.trim())
  if (f.kind) p.set('kind', f.kind)
  if (f.status) p.set('status', f.status)
  if (f.range === '7' || f.range === '30') p.set('from', isoDay(new Date(Date.now() - (Number(f.range) - 1) * 86_400_000)))
  if (f.range === 'custom') {
    if (f.from) p.set('from', f.from)
    if (f.to) p.set('to', f.to)
  }
  if (f.sort !== 'newest') p.set('sort', f.sort)
  p.set('page', String(f.page))
  p.set('size', String(f.size))
  return p.toString()
}

/** What the address bar shows (only what differs from the defaults). */
function urlQuery(f: Filters): string {
  const p = new URLSearchParams()
  if (f.q.trim()) p.set('q', f.q.trim())
  if (f.kind) p.set('kind', f.kind)
  if (f.status) p.set('status', f.status)
  if (f.range !== 'any') p.set('range', f.range)
  if (f.range === 'custom' && f.from) p.set('from', f.from)
  if (f.range === 'custom' && f.to) p.set('to', f.to)
  if (f.sort !== 'newest') p.set('sort', f.sort)
  if (f.page > 1) p.set('page', String(f.page))
  if (f.size !== 10) p.set('size', String(f.size))
  const s = p.toString()
  return s ? `?${s}` : ''
}

const active = (f: Filters) => Boolean(f.q.trim() || f.kind || f.status || f.range !== 'any')

export default function InterviewsPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [filters, setFilters] = useState<Filters | null>(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState<Page | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [summary, setSummary] = useState<Summary | null>(null)
  const listTop = useRef<HTMLDivElement>(null)
  const [oneOnOne, setOneOnOne] = useState(false)
  const [waitBusy, setWaitBusy] = useState(false)
  const setWaitlist = async (on: boolean) => {
    setWaitBusy(true)
    try {
      const r = await request<{ waitlist: boolean }>('/api/interviews/waitlist', { method: on ? 'POST' : 'DELETE' })
      setSummary((x) => (x ? { ...x, waitlist: r.waitlist } : x))
      toast(r.waitlist ? 'You’re on the list. We’ll tell you when 1:1 interviews open.' : 'You’ve left the list.', 'success')
      setOneOnOne(false)
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setWaitBusy(false)
    }
  }

  // Opened from a job ("Practise an interview"): set it up for that job.
  useEffect(() => {
    const jid = Number(new URLSearchParams(window.location.search).get('job'))
    if (Number.isInteger(jid) && jid > 0) {
      navigate(`/interviews/new?job=${jid}`)
      return
    }
    const f = fromUrl()
    setFilters(f)
    setSearch(f.q)
    request<Summary>('/api/interviews/summary').then(setSummary).catch(() => setSummary({ progress: [], open: null, total: 0 }))
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const update = (patch: Partial<Filters>, keepPage = false) => setFilters((f) => (f ? { ...f, ...patch, page: keepPage ? (patch.page ?? f.page) : 1 } : f))

  // Search as you type, after a short pause.
  useEffect(() => {
    if (!filters || search === filters.q) return
    const t = setTimeout(() => update({ q: search }), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const load = useCallback(async (f: Filters) => {
    setLoading(true)
    setError(null)
    try {
      setPage(await request<Page>(`/api/interviews?${apiQuery(f)}`))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!filters) return
    window.history.replaceState(window.history.state, '', `/interviews${urlQuery(filters)}`)
    void load(filters)
  }, [filters, load])

  const remove = async (s: SessionSummary) => {
    if (!window.confirm(`Delete this ${KINDS[s.kind].label.toLowerCase()} interview and its debrief?`)) return
    try {
      await request(`/api/interviews/${s.id}`, { method: 'DELETE' })
      toast('Interview deleted.', 'success')
      if (filters) {
        if (page && page.items.length === 1 && filters.page > 1) update({ page: filters.page - 1 }, true)
        else void load(filters)
      }
      request<Summary>('/api/interviews/summary').then(setSummary).catch(() => {})
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }

  const goPage = (n: number) => {
    update({ page: n }, true)
    listTop.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }
  const clear = () => {
    setSearch('')
    setFilters((f) => ({ ...EMPTY, size: f?.size ?? 10 }))
  }

  const pages = page ? Math.max(1, Math.ceil(page.total / page.size)) : 1
  const open = summary?.open

  return (
    <div className="iv wide">
      <header className="iv-head iv-head-row">
        <div>
          <h1>Interviews</h1>
          <p>Practise with an AI interviewer that asks follow-ups on your real experience, nudges you when you’re stuck, and debriefs you like a hiring committee.</p>
        </div>
        <div className="iv-head-actions">
          <button className="btn" onClick={() => setOneOnOne(true)} aria-haspopup="dialog">
            1:1 Interview <span className="iv-soon-tag">{summary?.waitlist ? 'On the list' : 'Coming soon'}</span>
          </button>
          <button className="btn primary" onClick={() => navigate('/interviews/new')}>AI Interview<ArrowRightIcon /></button>
        </div>
      </header>

      {oneOnOne && (
        <>
          <div className="overlay" onClick={() => setOneOnOne(false)} />
          <div className="sheet iv-1on1" role="dialog" aria-modal="true" aria-labelledby="oo-h">
            <div className="grabber" />
            <h2 id="oo-h">1:1 interviews with a person</h2>
            <p>Practice rounds with an experienced interviewer, by video, with written feedback. They aren’t open yet.</p>
            {summary?.waitlist ? (
              <p className="iv-1on1-on">You’re on the list: we’ll tell you as soon as they open.</p>
            ) : (
              <p>Want to hear the moment they open? Until then, an AI interview is the closest practice.</p>
            )}
            <div className="row-actions">
              {summary?.waitlist
                ? <button className="btn" onClick={() => void setWaitlist(false)} disabled={waitBusy}>Leave the list</button>
                : <button className="btn primary" onClick={() => void setWaitlist(true)} disabled={waitBusy}>Tell me when they open</button>}
              <button className="btn" onClick={() => { setOneOnOne(false); navigate('/interviews/new') }}>Start an AI interview</button>
            </div>
          </div>
        </>
      )}

      {open && (
        <div className="iv-resume" role="status">
          <span className={`ivl-icon ${open.kind}`}>{(() => { const I = KIND_ICON[open.kind]; return <I /> })()}</span>
          <span className="ivr-main">
            <b>{open.status === 'live' ? 'You have an interview in progress' : 'You set up an interview'}</b>
            <small>{KINDS[open.kind].label} · {open.jobTitle || open.topic} · {open.turns} {open.turns === 1 ? 'answer' : 'answers'} so far</small>
          </span>
          <button className="btn primary sm" onClick={() => navigate(`/interviews/${open.id}`)}>{open.status === 'live' ? 'Rejoin' : 'Start'}<ArrowRightIcon /></button>
        </div>
      )}

      <section aria-labelledby="pop-h" className="iv-popular">
        <div className="iv-sec-head">
          <h2 id="pop-h">Popular mock AI interviews</h2>
          <button className="sec-link" onClick={() => navigate('/interviews/types')}>View all {Object.keys(KINDS).length}<ChevronRight /></button>
        </div>
        <div className="iv-kinds three">
          {POPULAR.map((k) => <KindCard key={k} kind={k} onClick={() => navigate(`/interviews/new?kind=${k}`)} />)}
        </div>
      </section>

      {summary && summary.progress.length > 0 && (
        <section className="iv-progress" aria-labelledby="prog-h">
          <h2 id="prog-h">Your progress</h2>
          <ul>
            {summary.progress.map((p) => {
              const Icon = KIND_ICON[p.kind]
              const trend = p.scores.length > 1 ? p.scores[p.scores.length - 1] - p.scores[0] : 0
              return (
                <li key={p.kind}>
                  <span className={`ivl-icon ${p.kind}`}><Icon /></span>
                  <span className="ivp-main">
                    <b>{KINDS[p.kind].label}</b>
                    <small>{p.count} scored · average {p.average.toFixed(1)} of 4{trend > 0.2 ? ' · improving' : trend < -0.2 ? ' · slipping' : ''}</small>
                  </span>
                  <span className="ivp-bars" aria-label={`Recent scores: ${p.scores.join(', ')} of 4`}>
                    {p.scores.map((x, i) => <i key={i} style={{ height: `${(x / 4) * 100}%` }} className={x >= 3 ? 'good' : x >= 2 ? 'mid' : 'low'} />)}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section className="iv-history" aria-labelledby="past-h">
        <div className="iv-sec-head" ref={listTop}>
          <h2 id="past-h">Past interviews</h2>
          {page && <span className="sec-count">{page.total} {page.total === 1 ? 'interview' : 'interviews'}{filters && active(filters) ? ' match' : ''}</span>}
        </div>

        {filters && (
          <div className="iv-filters" role="search">
            <label className="ivh-search">
              <SearchIcon aria-hidden="true" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search round, topic or job" aria-label="Search interviews" maxLength={80} />
            </label>
            <select value={filters.kind} onChange={(e) => update({ kind: e.target.value })} aria-label="Round">
              <option value="">All rounds</option>
              {(Object.keys(KINDS) as InterviewKind[]).map((k) => <option key={k} value={k}>{KINDS[k].label}</option>)}
            </select>
            <select value={filters.status} onChange={(e) => update({ status: e.target.value })} aria-label="Status">
              <option value="">Any status</option>
              {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
            <select value={filters.range} onChange={(e) => update({ range: e.target.value as Range })} aria-label="Date">
              <option value="any">Any time</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="custom">Custom dates…</option>
            </select>
            {filters.range === 'custom' && (
              <span className="ivh-dates">
                <input type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => update({ from: e.target.value })} aria-label="From" />
                <span aria-hidden="true">to</span>
                <input type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => update({ to: e.target.value })} aria-label="To" />
              </span>
            )}
            <select value={filters.sort} onChange={(e) => update({ sort: e.target.value })} aria-label="Sort">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="score">Best score</option>
            </select>
            {active(filters) && <button className="link-btn" onClick={clear}>Clear filters</button>}
          </div>
        )}

        {error ? (
          <div className="iv-list-msg error" role="alert">
            <p>Couldn’t load your interviews: {error}</p>
            <button className="btn sm" onClick={() => filters && void load(filters)}>Try again</button>
          </div>
        ) : !page ? (
          <ul className="iv-hlist" aria-busy="true">{[0, 1, 2].map((i) => <li key={i} className="skeleton iv-hskel" />)}</ul>
        ) : page.items.length === 0 ? (
          filters && active(filters) ? (
            <div className="iv-list-msg">
              <p>No interviews match these filters.</p>
              <button className="link-btn" onClick={clear}>Clear filters</button>
            </div>
          ) : (
            <div className="iv-list-msg">
              <p><b>No interviews yet.</b> Pick a round above, or start an AI interview and set it up your way. Every interview and its debrief is kept here.</p>
            </div>
          )
        ) : (
          <ul className={`iv-hlist ${loading ? 'busy' : ''}`} aria-busy={loading}>
            {page.items.map((p) => <HistoryRow key={p.id} p={p} onOpen={() => navigate(`/interviews/${p.id}`)} onDelete={() => void remove(p)} />)}
          </ul>
        )}

        {page && page.total > 0 && filters && (
          <nav className="iv-pager" aria-label="Pages">
            <span className="ivp-range">{(page.page - 1) * page.size + 1}–{Math.min(page.total, page.page * page.size)} of {page.total}</span>
            <span className="ivp-nav">
              <button className="btn sm" onClick={() => goPage(page.page - 1)} disabled={page.page <= 1} aria-label="Previous page"><ChevronLeft /></button>
              {pageList(page.page, pages).map((n, i) => n === 0
                ? <span key={`gap${i}`} className="ivp-gap" aria-hidden="true">…</span>
                : <button key={n} className={`btn sm ${n === page.page ? 'on' : ''}`} onClick={() => goPage(n)} aria-current={n === page.page ? 'page' : undefined}>{n}</button>)}
              <button className="btn sm" onClick={() => goPage(page.page + 1)} disabled={page.page >= pages} aria-label="Next page"><ChevronRight /></button>
            </span>
            <label className="ivp-size">
              <span>Per page</span>
              <select value={filters.size} onChange={(e) => update({ size: Number(e.target.value) })}>
                {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          </nav>
        )}
      </section>
    </div>
  )
}

/** Page numbers to show: first, last, and one either side of the current one (0 = a gap). */
function pageList(cur: number, total: number): number[] {
  const out: number[] = []
  for (let n = 1; n <= total; n++) {
    if (n === 1 || n === total || Math.abs(n - cur) <= 1) out.push(n)
    else if (out[out.length - 1] !== 0) out.push(0)
  }
  return out
}

function HistoryRow({ p, onOpen, onDelete }: { p: SessionSummary; onOpen: () => void; onDelete: () => void }) {
  const Icon = KIND_ICON[p.kind]
  const st = p.status as SessionStatus
  const action =
    st === 'completed' ? 'View report'
      : st === 'live' ? 'Rejoin'
        : st === 'ready' ? 'Start'
          : st === 'scoring' ? 'Scoring…'
            : (st === 'ended' || st === 'expired' || st === 'failed') && p.turns > 0 ? 'Get debrief'
              : 'Details'
  return (
    <li className="iv-hrow">
      <button className="ivh-main" onClick={onOpen}>
        <span className={`ivl-icon ${p.kind}`}><Icon /></span>
        <span className="ivh-text">
          <b>{p.jobTitle || p.topic}</b>
          <small>{KINDS[p.kind].label} · {p.mode === 'video' ? 'Face to face' : 'Chat'}</small>
        </span>
        <span className="ivh-when">
          <span>{fmtDate(p.createdAt)}</span>
          <small>{p.duration != null ? `${p.duration} of ${p.minutes} min` : `${p.minutes} min planned`}</small>
        </span>
        <span className="ivh-status"><StatusBadge status={st} /></span>
        <span className="ivh-score">
          {p.score != null ? <><b>{p.score.toFixed(1)}</b><small>/4</small></> : <small>–</small>}
          {p.verdict && <VerdictPill verdict={p.verdict} />}
        </span>
        <span className="ivh-act">{action}<ChevronRight /></span>
      </button>
      <button className="ivl-del" onClick={onDelete} aria-label={`Delete the ${KINDS[p.kind].label} interview from ${fmtDate(p.createdAt)}`}><XIcon /></button>
    </li>
  )
}
