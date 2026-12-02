'use client'

/** Every interview round the app supports, with what each tests and how it runs. Pick one to set it up. */
import { KindCard } from '@/components/interviews/parts'
import { useNavigate } from '@/components/Navigation'
import PageHeader from '@/components/PageHeader'
import { KINDS, STAGES } from '@/lib/interviews'
import type { InterviewKind } from '@/lib/interviews'

const ORDER: InterviewKind[] = ['coding', 'behavioral', 'resume', 'system-design', 'technical', 'hr']

export default function InterviewTypesPage() {
  const navigate = useNavigate()
  return (
    <div className="iv wide">
      <PageHeader title="All interview types" sub={`${ORDER.length} rounds, each with its own interviewer brief and scoring rubric.`} backTo="/interviews" />
      <ul className="iv-types">
        {ORDER.map((k) => (
          <li key={k}>
            <KindCard kind={k} onClick={() => navigate(`/interviews/new?kind=${k}`)} />
            <div className="ivt-more">
              <span className="ivt-label">Scored on</span>
              <span>{KINDS[k].areas.join(', ')}</span>
              <span className="ivt-label">How it goes</span>
              <span>{STAGES[k].map((x) => x.label).join(' → ')}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
