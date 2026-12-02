'use client'

/**
 * "Apply to all shortlisted": start an application for each shortlisted job
 * that doesn't have one, prepare a resume for it and fill its form in the
 * background. Each one stops before Submit and waits under Applications →
 * Needs you, so nothing is sent without you.
 */
import { useState } from 'react'

import { useNavigate } from '@/components/Navigation'
import { useToast } from '@/components/Toast'
import { request } from '@/lib/api'
import type { JobListItem } from '@/lib/types'

const MAX = 15

type Result = { job_id: number; session_id: number | null; outcome: 'started' | 'open' | 'skipped'; note: string | null }

export default function BatchApply({ jobs }: { jobs: JobListItem[] }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [tailor, setTailor] = useState(false)
  const [busy, setBusy] = useState(false)
  const [results, setResults] = useState<Result[] | null>(null)
  const fresh = jobs.filter((j) => !j.session_status)
  const pick = fresh.slice(0, MAX)
  if (!fresh.length && !results) return null

  const go = async () => {
    setBusy(true)
    try {
      const r = await request<{ results: Result[] }>('/api/apply/batch', { method: 'POST', body: JSON.stringify({ job_ids: pick.map((j) => j.id), tailor }) })
      setResults(r.results)
      const n = r.results.filter((x) => x.outcome === 'started').length
      toast(n ? `${n} application${n === 1 ? '' : 's'} started. Each stops before Submit.` : 'No new applications were started.', n ? 'success' : 'info')
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const title = (id: number) => {
    const j = jobs.find((x) => x.id === id)
    return j ? `${j.title} · ${j.company_name}` : `Job ${id}`
  }

  return (
    <>
      <div className="batch-bar">
        <span>
          <b>{fresh.length} shortlisted job{fresh.length === 1 ? '' : 's'}</b> without an application yet.
        </span>
        <button className="btn primary sm" onClick={() => { setResults(null); setOpen(true) }}>
          Apply to {fresh.length > MAX ? `the first ${MAX}` : fresh.length === 1 ? 'it' : `all ${fresh.length}`}
        </button>
      </div>

      {open && (
        <>
          <div className="overlay" onClick={() => !busy && setOpen(false)} />
          <div className="sheet batch-sheet" role="dialog" aria-modal="true" aria-labelledby="batch-h">
            <div className="grabber" />
            <h2 id="batch-h">{results ? 'Applications started' : `Apply to ${pick.length} job${pick.length === 1 ? '' : 's'}`}</h2>
            {!results ? (
              <>
                <p className="muted small">
                  For each job, a resume is prepared and attached and the form is filled in the background. Each one <b>stops before Submit</b> and waits under
                  Applications → Needs you, where you check the answers and send it. If a site asks you to sign in, you do that in its live page.
                </p>
                <ul className="batch-list">
                  {pick.map((j) => <li key={j.id}>{j.title} <span className="muted">· {j.company_name}</span></li>)}
                </ul>
                <label className="toggle small batch-tailor">
                  <input type="checkbox" checked={tailor} onChange={(e) => setTailor(e.target.checked)} />
                  <span>
                    <b>Tailor each resume to its job with AI</b>
                    <small>Slower, and uses one AI request per job. Off: your base resume is used as it is.</small>
                  </span>
                </label>
                <div className="row-actions">
                  <button className="btn" onClick={() => setOpen(false)} disabled={busy}>Not now</button>
                  <button className="btn primary" onClick={() => void go()} disabled={busy}>{busy ? 'Starting…' : 'Start applications'}</button>
                </div>
              </>
            ) : (
              <>
                <ul className="batch-list results">
                  {results.map((r) => (
                    <li key={r.job_id} className={r.outcome}>
                      <span className={`pill ${r.outcome === 'started' ? 'ok' : r.outcome === 'open' ? 'info' : 'bad'}`}>
                        {r.outcome === 'started' ? 'Started' : r.outcome === 'open' ? 'Already open' : 'Skipped'}
                      </span>
                      <span>
                        {r.session_id ? <button className="link-btn" onClick={() => navigate(`/apply/${r.session_id}`)}>{title(r.job_id)}</button> : title(r.job_id)}
                        {r.note && <small className="muted"> {r.note}</small>}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="row-actions">
                  <button className="btn" onClick={() => setOpen(false)}>Close</button>
                  <button className="btn primary" onClick={() => navigate('/tracker')}>Go to Applications</button>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </>
  )
}
