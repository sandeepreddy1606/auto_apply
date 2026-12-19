'use client'

/** Company enquiries from the landing page's "For companies" form. Owner only. */
import { useCallback, useEffect, useState } from 'react'

import PageHeader from '@/components/PageHeader'
import { useToast } from '@/components/Toast'
import { request } from '@/lib/api'

interface Enquiry {
  id: number
  name: string
  email: string
  company: string
  role: string
  topics: string[]
  size: string
  message: string
  created_at: string
  handled_at: string | null
}

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

export default function EnquiriesPage() {
  const toast = useToast()
  const [rows, setRows] = useState<Enquiry[] | null>(null)
  const [labels, setLabels] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [show, setShow] = useState<'open' | 'all'>('open')

  const load = useCallback(() => {
    request<{ requests: Enquiry[]; topics: { id: string; label: string }[] }>('/api/contact/requests')
      .then((r) => {
        setRows(r.requests)
        setLabels(Object.fromEntries(r.topics.map((t) => [t.id, t.label])))
      })
      .catch((e) => setError((e as Error).message))
  }, [])
  useEffect(load, [load])

  const mark = async (e: Enquiry, handled: boolean) => {
    try {
      await request(`/api/contact/requests/${e.id}`, { method: 'PATCH', body: JSON.stringify({ handled }) })
      setRows((rs) => rs?.map((r) => (r.id === e.id ? { ...r, handled_at: handled ? new Date().toISOString() : null } : r)) ?? rs)
      toast(handled ? `Marked ${e.company} as handled.` : `${e.company} is open again.`, 'success')
    } catch (err) {
      toast((err as Error).message, 'error')
    }
  }

  const open = rows?.filter((r) => !r.handled_at) ?? []
  const list = show === 'open' ? open : rows ?? []

  return (
    <>
      <PageHeader
        title="Company enquiries"
        sub="From the “For companies” form on the landing page. You’re emailed each one when email (SMTP) is set up."
        backTo="/settings"
      />
      {error ? (
        <div className="empty-state"><b>Couldn’t load the enquiries</b><p>{error}</p></div>
      ) : !rows ? (
        <p className="muted">Loading…</p>
      ) : rows.length === 0 ? (
        <div className="empty-state">
          <b>No enquiries yet</b>
          <p>When a company sends the form on the landing page, it appears here with what they want to talk about and how to reach them.</p>
        </div>
      ) : (
        <div className="enq">
          <div className="enq-tabs" role="tablist" aria-label="Which enquiries">
            <button role="tab" aria-selected={show === 'open'} className={show === 'open' ? 'on' : ''} onClick={() => setShow('open')}>To answer <em>{open.length}</em></button>
            <button role="tab" aria-selected={show === 'all'} className={show === 'all' ? 'on' : ''} onClick={() => setShow('all')}>All <em>{rows.length}</em></button>
          </div>
          {list.length === 0 ? (
            <div className="empty-state"><b>All answered</b><p>Every enquiry is marked handled.</p></div>
          ) : (
            <ul className="enq-list">
              {list.map((e) => (
                <li key={e.id} className={e.handled_at ? 'done' : ''}>
                  <div className="enq-head">
                    <div>
                      <b>{e.company}</b>
                      <span>{e.name}{e.role ? `, ${e.role}` : ''}{e.size ? ` · ${e.size} people` : ''}</span>
                    </div>
                    <time dateTime={e.created_at}>{when(e.created_at)}</time>
                  </div>
                  <p className="enq-topics">{e.topics.map((t) => <span key={t} className="pill">{labels[t] ?? t}</span>)}</p>
                  {e.message && <p className="enq-msg">{e.message}</p>}
                  <div className="enq-actions">
                    <a className="btn sm primary" href={`mailto:${e.email}?subject=${encodeURIComponent('Re: Kadamly for ' + e.company)}`}>Reply to {e.email}</a>
                    <button className="btn sm" onClick={() => void mark(e, !e.handled_at)}>{e.handled_at ? 'Mark as open' : 'Mark as handled'}</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  )
}
