/**
 * A public legal page (Privacy, Terms, Refunds) between the site's header and
 * footer: the title, its draft status and date, a contents list and the
 * sections. Server-rendered; no account needed.
 */
import type { ReactNode } from 'react'

import { SiteFooter, SiteNav } from './SiteChrome'

export interface LegalSection {
  id: string
  title: string
  body: ReactNode
}

export const LEGAL_UPDATED = '20 December 2026'

export default function LegalPage({ title, intro, sections }: { title: string; intro: ReactNode; sections: LegalSection[] }) {
  return (
    <div className="ld" id="top">
      <SiteNav />
      <main className="legal">
        <div className="ld-wrap legal-in">
          <header className="legal-head">
            <h1>{title}</h1>
            <p className="legal-status">
              <span>Draft</span>
              Last updated {LEGAL_UPDATED}. Being reviewed before payments open, so details may still change.
            </p>
            <div className="legal-intro">{intro}</div>
          </header>
          <nav className="legal-toc" aria-label="On this page">
            <h2>On this page</h2>
            <ol>{sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}</ol>
          </nav>
          <article className="legal-body">
            {sections.map((s) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`}>
                <h2 id={`${s.id}-h`}>{s.title}</h2>
                {s.body}
              </section>
            ))}
          </article>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
