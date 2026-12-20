'use client'

/**
 * Read: the topic's explanation as one article (the idea, how it works, the
 * Java, why it's fast, quick checks, common mistakes, interview questions),
 * with "On this page" and the key terms beside it. Progress is how far you've
 * scrolled; Next records the reading as done.
 */
import { useEffect, useMemo, useRef, useState } from 'react'

import Blocks from '@/components/learn/Blocks'
import { useNavigate } from '@/components/Navigation'
import { curriculumIds, stepLabel } from '@/lib/learn'
import type { CourseLang } from '@/lib/learn'
import type { PublicBlock as Block } from '@/lib/learn/public'

import { Foot, Line } from './shared'
import type { StageProps } from './shared'

interface Section { id: string; title: string; blocks?: Block[]; list?: string[]; qa?: { q: string; a: string }[]; links?: { title: string; url?: string; hint?: string }[] }

const words = (b: Block): string => {
  switch (b.t) {
    case 'p': case 'h': return b.text
    case 'tip': return `${b.title ?? ''} ${b.text}`
    case 'list': return b.items.join(' ')
    case 'table': case 'trace': return b.rows.flat().join(' ')
    case 'java': case 'python': return b.code
    case 'quiz': return b.item.prompt
    default: return ''
  }
}

/** Minutes to read, at about 200 words a minute (code reads slower, so it counts double). */
export function readMinutes(sections: Section[]): number {
  const n = sections.reduce((sum, s) => sum
    + (s.blocks ?? []).reduce((k, b) => k + words(b).split(/\s+/).length * (b.t === 'java' || b.t === 'python' ? 2 : 1), 0)
    + (s.list ?? []).join(' ').split(/\s+/).length
    + (s.qa ?? []).map((x) => `${x.q} ${x.a}`).join(' ').split(/\s+/).length, 0)
  return Math.max(1, Math.round(n / 200))
}

export function sectionsOf(t: StageProps['t'], lang: CourseLang = 'java'): Section[] {
  const out: Section[] = [
    { id: 'idea', title: 'The idea', blocks: t.steps.understand },
    { id: 'how', title: 'How it works', blocks: t.steps.logic },
    { id: 'java', title: stepLabel('java', lang), blocks: t.steps.java },
    { id: 'fast', title: lang === 'design' ? 'The numbers' : 'What it costs', blocks: t.steps.complexity },
    { id: 'check', title: 'Check yourself', blocks: t.steps.practise },
    { id: 'mistakes', title: 'Common mistakes', list: t.mistakes },
    { id: 'interview', title: 'In an interview', qa: t.interview },
    { id: 'takeaways', title: 'Key takeaways', list: t.takeaways },
    { id: 'more', title: 'More practice', links: t.morePractice?.map((x) => ({ title: `${x.title}${x.level ? ` · ${x.level}` : ''}`, url: x.url, hint: x.hint })) },
    { id: 'sources', title: 'Sources', links: t.sources },
  ]
  return out.filter((s) => (s.blocks?.length ?? 0) + (s.list?.length ?? 0) + (s.qa?.length ?? 0) + (s.links?.length ?? 0) > 0)
}

export default function ReadStage(props: StageProps) {
  const { t, slug, course, s, send, hint, next, complete, go } = props
  const navigate = useNavigate()
  const sections = useMemo(() => sectionsOf(t, course.lang), [t, course.lang])
  const minutes = readMinutes(sections)
  const ref = useRef<HTMLDivElement>(null)
  const [pct, setPct] = useState(0)
  const [active, setActive] = useState(sections[0]?.id)
  const [busy, setBusy] = useState(false)
  const [flash, setFlash] = useState(false)
  const titles = curriculumIds(course)

  // How far you've read: the workspace body scrolls on wide screens, the page on phones.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const own = el.scrollHeight > el.clientHeight + 4
      const top = own ? el.scrollTop : window.scrollY
      const range = own ? el.scrollHeight - el.clientHeight : document.documentElement.scrollHeight - window.innerHeight
      setPct(range <= 0 ? 1 : Math.min(1, top / range))
      // The section whose heading is nearest above a third of the way down.
      const line = window.innerHeight / 3
      let cur = sections[0]?.id
      for (const sec of sections) {
        const h = document.getElementById(`read-${sec.id}`)
        if (h && h.getBoundingClientRect().top <= line) cur = sec.id
      }
      setActive(cur)
    }
    measure()
    el.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      el.removeEventListener('scroll', measure)
      window.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [sections])

  // Hint: point at the key terms.
  useEffect(() => {
    if (!hint) return
    document.getElementById('read-terms')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setFlash(true)
    const id = setTimeout(() => setFlash(false), 1600)
    return () => clearTimeout(id)
  }, [hint])

  const jump = (id: string) => document.getElementById(`read-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const finish = async () => {
    setBusy(true)
    try {
      await complete('read')
    } finally {
      setBusy(false)
    }
    if (next) go(next.id)
  }

  return (
    <>
      <Line value={pct} />
      <div className="tw-body tw-read" ref={ref}>
        <article className="tw-article">
          <small className="tw-eyebrow">Step 1 · Read · {minutes} min</small>
          <h1>{t.tagline ?? t.title}</h1>
          {sections.map((sec, i) => (
            <section key={sec.id} id={`read-${sec.id}`} className="tw-sec" aria-labelledby={i ? `read-h-${sec.id}` : undefined}>
              {i > 0 && <h2 id={`read-h-${sec.id}`}>{sec.title}</h2>}
              {sec.blocks && <Blocks blocks={sec.blocks} topic={t.id} send={send} />}
              {sec.list && <ul className="tw-list">{sec.list.map((x) => <li key={x}>{x}</li>)}</ul>}
              {sec.qa && (
                <div className="tw-qa">
                  {sec.qa.map((x) => (
                    <details key={x.q}>
                      <summary>{x.q}</summary>
                      <p>{x.a}</p>
                    </details>
                  ))}
                </div>
              )}
              {sec.links && <ul className="tw-list">{sec.links.map((x) => (
                <li key={x.title}>
                  {x.url ? <a href={x.url} target="_blank" rel="noreferrer">{x.title}</a> : x.title}
                  {x.hint && <details className="tw-more-hint"><summary>Hint</summary>{x.hint}</details>}
                </li>
              ))}</ul>}
            </section>
          ))}
        </article>

        <aside className="tw-rail" aria-label="On this page">
          <h3>On this page</h3>
          <ol className="tw-toc">
            {sections.map((sec) => (
              <li key={sec.id}><button className={active === sec.id ? 'on' : ''} onClick={() => jump(sec.id)} aria-current={active === sec.id ? 'location' : undefined}>{sec.title}</button></li>
            ))}
          </ol>
          {(t.terms?.length ?? 0) > 0 && (
            <div id="read-terms" className={flash ? 'flash' : ''}>
              <h3>Key terms</h3>
              <dl className="tw-terms">
                {t.terms!.map((x) => <div key={x.term}><dt>{x.term}</dt><dd>{x.def}</dd></div>)}
              </dl>
            </div>
          )}
          <h3>You’ll be able to</h3>
          <ul className="tw-goals">{t.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
          {t.prerequisites.length > 0 && (
            <>
              <h3>Builds on</h3>
              <ul className="tw-prereqs">
                {t.prerequisites.map((p) => {
                  const info = titles.get(p)
                  return (
                    <li key={p}>
                      {info?.written ? <button onClick={() => navigate(`/learn/${slug}/${p}`)}>{info.title}</button> : <span>{info?.title ?? p}</span>}
                      <small>{s?.topics[p]?.mastered ? 'mastered' : info?.written ? 'recommended first' : 'coming soon'}</small>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </aside>
      </div>
      <Foot
        back={{ label: 'Topic overview', onClick: () => go('intro') }}
        text={pct >= 0.98 ? 'You’ve read it all' : `Scroll to read · ${Math.round(pct * 100)}% done`}
        next={next ? { label: `Next: ${next.label}`, onClick: () => void finish(), busy } : undefined}
      />
    </>
  )
}
