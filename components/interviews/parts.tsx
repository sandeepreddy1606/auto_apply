import { BriefcaseIcon, ChatIcon, CodeIcon, DocIcon, LayersIcon, SparkIcon } from '@/components/Icons'
import { KINDS, splitCode, STATUS_LABEL, VERDICTS } from '@/lib/interviews'
import type { InterviewKind, SessionStatus, Verdict } from '@/lib/interviews'

export const KIND_ICON: Record<InterviewKind, typeof CodeIcon> = {
  coding: CodeIcon,
  'system-design': LayersIcon,
  behavioral: ChatIcon,
  resume: DocIcon,
  technical: SparkIcon,
  hr: BriefcaseIcon,
}

/** `code` and **bold** inside a line, as elements. Everything else stays plain text. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('`') && p.endsWith('`') && p.length > 2 ? <code key={i} className="msg-ic">{p.slice(1, -1)}</code>
          : p.startsWith('**') && p.endsWith('**') && p.length > 4 ? <strong key={i}>{p.slice(2, -2)}</strong>
            : p,
      )}
    </>
  )
}

/** A message's text with fenced code shown as code. Plain text only: no HTML from the model. */
export function MessageText({ text }: { text: string }) {
  return (
    <>
      {splitCode(text).map((p, i) =>
        p.code ? (
          <pre key={i} className="msg-code" tabIndex={0}><code>{p.text}</code></pre>
        ) : (
          <p key={i} className="msg-p"><Inline text={p.text.trim()} /></p>
        ),
      )}
    </>
  )
}

export const VERDICT_TONE: Record<Verdict, string> = { 'strong-hire': 'good', hire: 'good', 'lean-hire': 'mid', 'lean-no': 'low', no: 'low' }

export const VerdictPill = ({ verdict }: { verdict: Verdict }) => (
  <span className={`verdict ${VERDICT_TONE[verdict]}`}>{VERDICTS[verdict]}</span>
)

export const fmtClock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))

/** A round to pick: icon, name, what it tests, typical length. Used on the dashboard and on View all. */
export function KindCard({ kind, onClick, disabled }: { kind: InterviewKind; onClick: () => void; disabled?: boolean }) {
  const Icon = KIND_ICON[kind]
  const k = KINDS[kind]
  return (
    <button className={`iv-kind ${kind}`} onClick={onClick} disabled={disabled}>
      <span className="ik-icon"><Icon /></span>
      <b>{k.label}</b>
      <span className="ik-blurb">{k.blurb}</span>
      <span className="ik-areas">{`${k.areas.slice(0, 3).join(' · ')} · ${k.minutes} min`}</span>
    </button>
  )
}

const STATUS_TONE: Record<SessionStatus, string> = {
  ready: 'idle', live: 'live', ended: 'wait', scoring: 'wait', completed: 'good', failed: 'bad', expired: 'bad', abandoned: 'idle',
}

export const StatusBadge = ({ status }: { status: SessionStatus }) => (
  <span className={`iv-status ${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>
)
