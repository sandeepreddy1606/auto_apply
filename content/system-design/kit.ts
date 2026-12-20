/**
 * Shorthand for the system design course: the shared text and quiz helpers,
 * plus the design exercise every topic ends with. No code runs here: learners
 * write designs and check them against a checklist.
 */
import type { DesignExercise, Source } from '@/lib/learn/types'

export { choice, h, key, multi, ol, order, p, q, table, tip, trace, ul, warn } from '../dsa-java/kit'

export const design = (prompt: string, checklist: string[], hints?: string[]): DesignExercise => ({ prompt, checklist, hints })

/** The references the whole course leans on. */
export const PRIMER: Source = { title: 'The System Design Primer', url: 'https://github.com/donnemartin/system-design-primer', note: 'The best free overview, with diagrams and Anki cards' }
export const LATENCY: Source = { title: 'Latency numbers every programmer should know', url: 'https://gist.github.com/jboner/2841832', note: 'The numbers behind every estimate' }
export const TIH: Source = { title: 'Tech Interview Handbook: system design', url: 'https://www.techinterviewhandbook.org/system-design/', note: 'Interview format and preparation tips' }
export const ddia = (chapter: string): Source => ({ title: `Kleppmann, Designing Data-Intensive Applications, ${chapter}`, url: 'https://dataintensive.net/', note: 'The book to read once you have the basics (not free)' })
export const SRE: Source = { title: 'Google, Site Reliability Engineering (free online)', url: 'https://sre.google/sre-book/table-of-contents/', note: 'Overload, cascading failures and monitoring' }
