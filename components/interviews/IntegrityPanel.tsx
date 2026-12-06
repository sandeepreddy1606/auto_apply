'use client'

/**
 * The integrity section of an interview's report: the risk band, a timeline
 * across the interview with a lane per kind of observation, and the list of
 * events underneath. Observations, not verdicts: the band ends at "Needs
 * review", and nothing here disqualifies anyone.
 */
import { useEffect, useState } from 'react'

import { request } from '@/lib/api'
import type { Session } from '@/lib/interviews'
import { BAND_LABEL, eventLabel } from '@/lib/interviews/integrity'
import type { Category, Integrity, IntegrityEvent } from '@/lib/interviews/integrity'

const LANES: { id: Category; label: string }[] = [
  { id: 'browser', label: 'Window' },
  { id: 'clipboard', label: 'Clipboard' },
  { id: 'keyboard', label: 'Keyboard' },
  { id: 'display', label: 'Screens' },
  { id: 'camera', label: 'Camera' },
  { id: 'gaze', label: 'Attention' },
  { id: 'audio', label: 'Audio' },
  { id: 'network', label: 'Network' },
  { id: 'session', label: 'Room' },
]

const BAND_TEXT: Record<Integrity['band'], string> = {
  low: 'Nothing unusual stood out.',
  medium: 'A few things were noted. On their own they may be harmless.',
  high: 'Several things were noted, some of them together.',
  review: 'Something here needs a person to look at it. That isn’t a judgement: check the events below.',
}

const clock = (ms: number) => {
  const t = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}
const dur = (ms?: number) => (ms == null ? '' : ms < 60_000 ? `${Math.max(1, Math.round(ms / 1000))} s` : `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1000)} s`)

/** Details as words (they are codes, never text someone typed). */
function detailText(e: IntegrityEvent): string {
  const d = e.details ?? {}
  const bits: string[] = []
  if (typeof d.kind === 'string') bits.push(d.kind.replace(/_/g, ' '))
  if (typeof d.where === 'string') bits.push(`in the ${d.where === 'answer' ? 'answer box' : d.where === 'editor' ? 'code editor' : 'page'}`)
  if (typeof d.chars === 'number' && d.chars > 0) bits.push(`${d.chars} characters`)
  if (typeof d.files === 'number' && d.files > 0) bits.push(`${d.files} file${d.files === 1 ? '' : 's'}`)
  if (typeof d.how === 'string') bits.push(d.how === 'hidden' ? 'switched tab or minimised' : 'another window')
  if (typeof d.count === 'number') bits.push(`${d.count} faces`)
  if (typeof d.direction === 'string') bits.push(d.direction)
  return bits.join(' · ')
}

export default function IntegrityPanel({ s }: { s: Session }) {
  const [data, setData] = useState<{ events: IntegrityEvent[]; summary: Integrity } | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    request<{ events: IntegrityEvent[]; summary: Integrity }>(`/api/interviews/${s.id}/events`).then(setData).catch((e: Error) => setError(e.message))
  }, [s.id])

  if (error) return <section className="ig card"><p className="iv-muted">Couldn’t load the integrity log: {error}</p></section>
  if (!data) return <section className="ig card" aria-busy="true"><p className="iv-muted">Loading the integrity log…</p></section>

  const start = Date.parse(s.startedAt)
  const end = Math.max(start + 60_000, s.endedAt ? Date.parse(s.endedAt) : start + s.minutes * 60_000, ...data.events.map((e) => Date.parse(e.at) + (e.ms ?? 0)))
  const span = end - start
  const pos = (t: number) => `${Math.min(100, Math.max(0, ((t - start) / span) * 100))}%`
  const lanes = LANES.filter((l) => data.events.some((e) => e.category === l.id))
  const { summary } = data

  return (
    <section className="ig card" aria-labelledby="ig-h">
      <div className="ig-head">
        <div>
          <h2 id="ig-h">Integrity</h2>
          <p>{BAND_TEXT[summary.band]}</p>
        </div>
        <span className={`ig-band ${summary.band}`}>{BAND_LABEL[summary.band]}<small>{summary.score} points</small></span>
      </div>

      {data.events.length === 0 ? (
        <p className="ig-empty">No events were recorded during this interview.</p>
      ) : (
        <>
          <div className="ig-timeline" role="img" aria-label={`Timeline of ${data.events.length} events over ${clock(span)}`}>
            {lanes.map((l) => (
              <div key={l.id} className="ig-lane">
                <span className="ig-lane-name">{l.label}</span>
                <span className="ig-track">
                  {data.events.filter((e) => e.category === l.id).map((e) => {
                    const t = Date.parse(e.at)
                    const w = e.ms ? Math.max(0.6, (e.ms / span) * 100) : 0
                    return (
                      <i
                        key={e.id}
                        className={`ig-mark ${e.severity} ${w ? 'span' : ''}`}
                        style={{ left: pos(t), ...(w ? { width: `${Math.min(w, 100)}%` } : {}) }}
                        title={`${clock(t - start)} · ${eventLabel(e.type)}${e.ms ? ` · ${dur(e.ms)}` : ''}`}
                      />
                    )
                  })}
                </span>
              </div>
            ))}
            <div className="ig-axis" aria-hidden="true"><span>0:00</span><span>{clock(span / 2)}</span><span>{clock(span)}</span></div>
          </div>

          <ol className="ig-list">
            {data.events.map((e) => (
              <li key={e.id} className={e.severity}>
                <span className="ig-at">{clock(Date.parse(e.at) - start)}</span>
                <span className={`ig-sev ${e.severity}`}>{e.severity}</span>
                <span className="ig-what">
                  <b>{eventLabel(e.type)}</b>
                  {(e.ms != null || detailText(e)) && <small>{[dur(e.ms), detailText(e)].filter(Boolean).join(' · ')}</small>}
                </span>
                <span className="ig-src">{e.source === 'server' ? 'Server' : 'Browser'}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      <p className="ig-fine">Observations, not verdicts: a single glance away or tab switch counts for little. Nothing here was recorded as audio or video.</p>
    </section>
  )
}
