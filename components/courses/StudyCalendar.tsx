'use client'

/**
 * A month calendar of study days: shade shows how much you finished that day,
 * consecutive days join into one band, today is ringed. Above it: current
 * streak, best streak and active days this month.
 */
import { useState } from 'react'

import { ChevronLeft, ChevronRight } from '@/components/Icons'
import { localDay, longestStreak, streakOf } from '@/lib/courses'

const MONTH = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })
const LONG = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const level = (n: number) => (n >= 5 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0)

export default function StudyCalendar({ days, ready }: { days: Record<string, number>; ready: boolean }) {
  const now = new Date()
  const today = localDay(now)
  const [view, setView] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const first = new Date(view.y, view.m, 1)
  const lead = (first.getDay() + 6) % 7 // Monday first
  const count = new Date(view.y, view.m + 1, 0).getDate()
  const cells = Array.from({ length: lead + count }, (_, i) => (i < lead ? null : localDay(new Date(view.y, view.m, i - lead + 1))))
  const isCurrent = view.y === now.getFullYear() && view.m === now.getMonth()
  // Activity is kept for about a year, so look back no further than that.
  const oldest = (now.getFullYear() - view.y) * 12 + now.getMonth() - view.m >= 12

  const streak = streakOf(days, today)
  const best = longestStreak(days)
  const active = cells.filter((d) => d && days[d]).length
  const total = cells.reduce((n, d) => n + (d ? days[d] ?? 0 : 0), 0)
  const move = (by: number) => setView((v) => {
    const d = new Date(v.y, v.m + by, 1)
    return { y: d.getFullYear(), m: d.getMonth() }
  })

  return (
    <section className="cal-card" aria-labelledby="cal-h">
      <div className="cal-stats">
        <div className="cs-main">
          <span className="cs-label">Current streak</span>
          <b className="cs-num">{ready ? streak : '–'}<small>{streak === 1 ? 'day' : 'days'}</small></b>
          <span className="cs-note">
            {!ready ? ' ' : days[today] ? 'Done for today. Nice.' : streak ? 'Finish one thing today to keep it going.' : 'Finish a lesson or a problem to start one.'}
          </span>
        </div>
        <dl className="cs-side">
          <div><dt>Best streak</dt><dd>{best} {best === 1 ? 'day' : 'days'}</dd></div>
          <div><dt>Active this month</dt><dd>{active} {active === 1 ? 'day' : 'days'}</dd></div>
          <div><dt>Finished this month</dt><dd>{total} {total === 1 ? 'item' : 'items'}</dd></div>
        </dl>
      </div>

      <div className="cal-head">
        <h2 id="cal-h">{MONTH.format(first)}</h2>
        <span className="cal-nav">
          <button className="icon-btn sm" onClick={() => move(-1)} disabled={oldest} aria-label="Previous month"><ChevronLeft /></button>
          <button className="icon-btn sm" onClick={() => move(1)} disabled={isCurrent} aria-label="Next month"><ChevronRight /></button>
        </span>
      </div>

      <div className="cal-grid" role="grid" aria-label={`Study days in ${MONTH.format(first)}`}>
        {WEEK.map((w) => <span key={w} className="cal-dow" role="columnheader">{w.slice(0, 2)}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} className="cal-day empty" aria-hidden="true" />
          const n = days[d] ?? 0
          const col = i % 7
          const prevOn = col > 0 && Boolean(cells[i - 1] && days[cells[i - 1]!])
          const nextOn = col < 6 && Boolean(cells[i + 1] && days[cells[i + 1]!])
          const date = new Date(view.y, view.m, Number(d.slice(8)))
          const label = `${LONG.format(date)}: ${n ? `${n} finished` : 'no study'}`
          return (
            <span
              key={d}
              role="gridcell"
              aria-label={label}
              title={label}
              className={`cal-day l${level(n)} ${n && prevOn ? 'jl' : ''} ${n && nextOn ? 'jr' : ''} ${d === today ? 'today' : ''} ${d > today ? 'future' : ''}`}
            >
              <span>{Number(d.slice(8))}</span>
            </span>
          )
        })}
      </div>

      <div className="cal-legend" aria-hidden="true">
        <span>Less</span>
        <i className="l1" /><i className="l2" /><i className="l3" />
        <span>More</span>
        {!isCurrent && <button className="cal-today" onClick={() => setView({ y: now.getFullYear(), m: now.getMonth() })}>Back to this month</button>}
      </div>
    </section>
  )
}
