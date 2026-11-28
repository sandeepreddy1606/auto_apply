import { CheckIcon, CodeIcon, LayersIcon } from '@/components/Icons'
import type { Level, Problem } from '@/lib/courses'

/** The square cover for a course: code brackets for DSA, stacked layers for system design. */
export function CourseMark({ slug, size = 'md' }: { slug: string; size?: 'md' | 'lg' }) {
  const Icon = slug === 'system-design' ? LayersIcon : CodeIcon
  return (
    <span className={`course-mark ${slug} ${size}`} aria-hidden="true">
      <Icon />
    </span>
  )
}

export function Meter({ done, total, label }: { done: number; total: number; label: string }) {
  return (
    <div className="c-meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
      <i style={{ width: `${pct(done, total)}%` }} />
    </div>
  )
}

/** Difficulty as coloured text, the way problem lists show it. */
export const Diff = ({ level }: { level: Level }) => <span className={`diff ${level.toLowerCase()}`}>{level}</span>

/** Solved tick, or an empty slot. Clickable when onToggle is given. */
export function Status({ on, label, onToggle }: { on: boolean; label: string; onToggle?: () => void }) {
  if (!onToggle) return <span className={`st ${on ? 'on' : ''}`} aria-label={on ? 'Done' : 'Not done'}>{on && <CheckIcon />}</span>
  return (
    <button className={`st btn-st ${on ? 'on' : ''}`} role="checkbox" aria-checked={on} aria-label={label} title={on ? 'Mark as not solved' : 'Mark as solved'} onClick={onToggle}>
      {on && <CheckIcon />}
    </button>
  )
}

/** Donut with solved / total in the middle. */
export function Ring({ done, total, label }: { done: number; total: number; label: string }) {
  const r = 52
  const c = 2 * Math.PI * r
  const f = total ? done / total : 0
  return (
    <div className="ring" role="img" aria-label={`${done} of ${total} ${label}`}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={r} className="ring-track" />
        {done > 0 && <circle cx="60" cy="60" r={r} className="ring-fill" strokeDasharray={`${c * f} ${c}`} transform="rotate(-90 60 60)" />}
      </svg>
      <span className="ring-text">
        <b>{done}<small>/{total}</small></b>
        <span>{label}</span>
      </span>
    </div>
  )
}

const LEVELS: Level[] = ['Easy', 'Medium', 'Hard']

/** Easy / Medium / Hard solved counts, each a small bar. */
export function LevelBars({ problems, solved }: { problems: Problem[]; solved: Set<string> }) {
  return (
    <ul className="lvl-bars">
      {LEVELS.map((lv) => {
        const all = problems.filter((p) => p.level === lv)
        const n = all.filter((p) => solved.has(p.id)).length
        return (
          <li key={lv} className={lv.toLowerCase()}>
            <span className="lb-name">{lv}</span>
            <span className="lb-num"><b>{n}</b>/{all.length}</span>
            <span className="lb-bar"><i style={{ width: `${pct(n, all.length)}%` }} /></span>
          </li>
        )
      })}
    </ul>
  )
}

export const pct = (done: number, total: number) => (total ? Math.round((done / total) * 100) : 0)
