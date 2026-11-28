import type { Block } from '@/lib/courses'

const TIP_LABEL = { tip: 'Tip', warn: 'Watch out', key: 'Key idea' } as const

/** Renders a lesson's content blocks. Plain text only: no HTML from data. */
export default function LessonBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="lesson-body">
      {blocks.map((b, i) => {
        switch (b.t) {
          case 'p':
            return <p key={i}>{b.text}</p>
          case 'h':
            return <h3 key={i}>{b.text}</h3>
          case 'list': {
            const items = b.items.map((it, j) => <li key={j}>{it}</li>)
            return (
              <div key={i} className="lb-list">
                {b.title && <h3>{b.title}</h3>}
                {b.ordered ? <ol>{items}</ol> : <ul>{items}</ul>}
              </div>
            )
          }
          case 'code':
            return (
              <figure key={i} className="lb-code">
                {b.caption && <figcaption>{b.caption}</figcaption>}
                <pre tabIndex={0} aria-label={b.caption || `${b.lang} code`}>
                  <code>{b.code}</code>
                </pre>
              </figure>
            )
          case 'table':
            return (
              <figure key={i} className="lb-table">
                {b.caption && <figcaption>{b.caption}</figcaption>}
                <div className="lb-table-scroll" tabIndex={0}>
                  <table>
                    <thead>
                      <tr>{b.head.map((h, j) => <th key={j} scope="col">{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {b.rows.map((r, j) => (
                        <tr key={j}>{r.map((c, k) => (k === 0 ? <th key={k} scope="row">{c}</th> : <td key={k}>{c}</td>))}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </figure>
            )
          case 'tip': {
            const tone = b.tone ?? 'tip'
            return (
              <aside key={i} className={`lb-tip ${tone}`}>
                <b>{b.title ?? TIP_LABEL[tone]}</b>
                <p>{b.text}</p>
              </aside>
            )
          }
        }
      })}
    </div>
  )
}
