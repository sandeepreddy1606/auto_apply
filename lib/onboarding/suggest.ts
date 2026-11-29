/**
 * Suggestions for the onboarding confirm screen, all derived from the resume:
 * target roles, seniority, years of experience, locations and companies to
 * watch. The customer only confirms or edits them. Pure: no I/O.
 */
import { SUGGESTED_COMPANIES } from '@/lib/companies/suggested'
import { experienceYearsFromFacts } from '@/lib/jobs/context'
import type { JobPrefs } from '@/lib/types'

import type { StructuredResume } from './resume-text'

/** Job titles reduced to a role you'd search for: "Software Engineer II at X" → "Software Engineer". */
export function roleOf(title: string): string {
  let t = title
    .replace(/\s+(at|@|-|–|—|,)\s+.*$/i, '')
    .replace(/\((?:[^)]*)\)/g, ' ')
    .replace(/\b(I{1,3}|IV|V|[1-5])\b\s*$/i, '')
    .replace(/\b(sr\.?|senior|jr\.?|junior|lead|principal|staff|associate|trainee|graduate|intern(ship)?)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (/^sde$|software development engineer/i.test(t)) t = 'Software Engineer'
  if (/^(systems?|software|application) engineer$/i.test(t)) t = 'Software Engineer'
  return t.replace(/\b([a-z])/g, (m) => m.toUpperCase())
}

const FAMILY: [RegExp, string][] = [
  [/backend|back-end|server/i, 'Backend Engineer'],
  [/frontend|front-end|react|ui engineer/i, 'Frontend Engineer'],
  [/full ?stack/i, 'Full Stack Engineer'],
  [/data engineer/i, 'Data Engineer'],
  [/machine learning|ml engineer|\bai\b/i, 'Machine Learning Engineer'],
  [/data scien/i, 'Data Scientist'],
  [/devops|site reliability|sre\b|platform engineer/i, 'DevOps Engineer'],
  [/android|ios|mobile/i, 'Mobile Engineer'],
  [/qa|test|sdet|quality/i, 'QA Engineer'],
]

export interface Suggestions {
  roles: string[]
  seniority: JobPrefs['seniority']
  years: number
  locations: string[]
  companies: { name: string; url: string; about: string }[]
}

export function suggestFromResume(r: StructuredResume): Suggestions {
  const roles: string[] = []
  const add = (x: string) => {
    const v = x.trim()
    if (v && v.length <= 50 && !roles.some((y) => y.toLowerCase() === v.toLowerCase())) roles.push(v)
  }
  for (const e of r.experience.slice(0, 2)) if (e.title) add(roleOf(e.title))
  if (r.headline) add(roleOf(r.headline))
  // The role family the resume points to, from titles, headline and skills.
  const signal = [r.headline, ...r.experience.slice(0, 2).map((e) => e.title), ...r.skills.flatMap((g) => g.items)].join(' ')
  for (const [re, role] of FAMILY) if (re.test(signal)) add(role)
  if (!roles.some((x) => /software engineer/i.test(x)) && /engineer|developer/i.test(roles.join(' ') || 'engineer')) add('Software Engineer')

  const years = experienceYearsFromFacts(r.experience.map((e) => e.dates)) ?? 0
  const rounded = Math.round(years * 10) / 10
  const seniority: JobPrefs['seniority'] =
    !r.experience.length ? ['intern', 'new_grad'] : years < 1 ? ['new_grad', 'junior'] : years < 3 ? ['junior', 'mid'] : years < 7 ? ['mid', 'senior'] : ['senior']

  const locations: string[] = []
  for (const l of [r.location, ...r.experience.slice(0, 1).map((e) => e.location)]) {
    const city = (l || '').split(/[,|]/)[0].trim()
    if (city && !/remote/i.test(city) && !locations.includes(city)) locations.push(city)
  }

  return {
    roles: roles.slice(0, 4),
    seniority,
    years: rounded,
    locations,
    companies: SUGGESTED_COMPANIES.slice(0, 12).map((c) => ({ name: c.name, url: c.url, about: c.about })),
  }
}
