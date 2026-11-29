/**
 * Onboarding: a resume's text → structured parts → the built-in LaTeX
 * template, which the existing resume engine must read back correctly.
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { headingKind, parseResumeText } from '@/lib/onboarding/resume-text'
import { suggestFromResume } from '@/lib/onboarding/suggest'
import { tex, toLatex } from '@/lib/onboarding/to-latex'
import { buildFacts } from '@/lib/resume/facts'
import { parseResume } from '@/lib/resume/latex/parse'
import { profileFromResume } from '@/lib/resume/profile-fill'

// What `pdftotext -layout` gives for a typical one-column resume.
const PDF = `Priya Sharma
Backend Engineer | Bengaluru, India
priya.sharma@example.com | +91 98765 43210 | linkedin.com/in/priyasharma | github.com/priyas

SUMMARY
Backend engineer with 3 years building payment APIs in Java and Go.

EXPERIENCE
Razorpay                                                    Bengaluru
Software Engineer II                                  Jan 2023 – Present
• Built a reconciliation service in Java and Spring Boot that settles 2M
  transactions a day across 14 banks.
• Cut p99 latency of the payouts API by 40% with Redis caching.
Infosys                                                       Mysuru
Systems Engineer                                     Jul 2021 – Dec 2022
• Migrated 30 batch jobs from cron to Kubernetes CronJobs.

PROJECTS
Ledger CLI | Go, PostgreSQL
• Double-entry ledger with an audit log.

EDUCATION
National Institute of Technology, Trichy                    2017 – 2021
B.Tech in Computer Science, CGPA 8.4

SKILLS
Languages: Java, Go, Python, SQL
Tools: Docker, Kubernetes, Redis, Kafka, AWS

CERTIFICATIONS
AWS Certified Developer – Associate
`

// A Word file's paragraphs: no bullet characters, one line per paragraph.
const DOCX = `Arjun Mehta
arjun.mehta@example.com
+91 91234 56789
Professional Experience
Frontend Developer at Swiggy, Hyderabad
Mar 2022 - Present
Rebuilt the restaurant onboarding flow in React and TypeScript, raising completed sign-ups by 18 percent.
Built a component library used by four product teams across web and mobile web.
Education
Bachelor of Engineering, Osmania University
2018 - 2022
Technical Skills
React, TypeScript, Next.js, Node.js, GraphQL, Jest
`

describe('reading resume text', () => {
  test('headings in different styles', () => {
    assert.equal(headingKind('WORK EXPERIENCE'), 'experience')
    assert.equal(headingKind('Technical Skills:'), 'skills')
    assert.equal(headingKind('Academic Projects'), 'projects')
    assert.equal(headingKind('Education'), 'education')
    assert.equal(headingKind('Built a reconciliation service in Java'), null)
    assert.equal(headingKind('Projects                                  2017 – 2021'), 'projects', 'a stray date beside the heading')
  })

  test('a PDF layout: contacts, dated entries, wrapped bullets, skills', () => {
    const { resume: r, confidence } = parseResumeText(PDF, { wrapped: true })
    assert.equal(r.name, 'Priya Sharma')
    assert.equal(r.email, 'priya.sharma@example.com')
    assert.equal(r.phone, '+91 98765 43210')
    assert.ok(r.links.some((l) => l.includes('linkedin.com/in/priyasharma')))
    assert.equal(r.experience.length, 2)
    assert.equal(r.experience[0].title, 'Software Engineer II')
    assert.equal(r.experience[0].org, 'Razorpay')
    assert.equal(r.experience[0].location, 'Bengaluru')
    assert.match(r.experience[0].dates, /Jan 2023 -- Present/)
    assert.equal(r.experience[0].bullets.length, 2)
    assert.match(r.experience[0].bullets[0], /14 banks\.$/, 'wrapped line joined back')
    assert.equal(r.education[0].org, 'National Institute of Technology, Trichy')
    assert.match(r.education[0].title, /B\.Tech/)
    assert.deepEqual(r.skills.map((g) => g.category), ['Languages', 'Tools'])
    assert.equal(r.projects[0].title, 'Ledger CLI')
    assert.equal(r.other[0].title, 'CERTIFICATIONS')
    assert.ok(confidence >= 0.85, `confidence ${confidence}`)
  })

  test('a Word file: unmarked bullets, "Title at Company"', () => {
    const { resume: r, confidence } = parseResumeText(DOCX)
    assert.equal(r.name, 'Arjun Mehta')
    assert.equal(r.experience.length, 1)
    assert.equal(r.experience[0].title, 'Frontend Developer')
    assert.equal(r.experience[0].org, 'Swiggy')
    assert.equal(r.experience[0].bullets.length, 2)
    assert.ok(r.skills[0].items.includes('React'))
    assert.ok(confidence >= 0.7, `confidence ${confidence}`)
  })

  test('nothing recognisable: low confidence, so the AI is asked', () => {
    const { confidence, missing } = parseResumeText('hello\nthis is not a resume')
    assert.ok(confidence < 0.5)
    assert.ok(missing.includes('email'))
  })
})

describe('the built-in LaTeX template', () => {
  test('escapes LaTeX special characters', () => {
    assert.equal(tex('R&D 50% #1 $5 a_b'), 'R\\&D 50\\% \\#1 \\$5 a\\_b')
  })

  test('the resume engine reads the generated file back', () => {
    const latex = toLatex(parseResumeText(PDF, { wrapped: true }).resume)
    const doc = parseResume(latex)
    assert.equal(doc.sections.map((s) => s.kind).join(','), 'summary,skills,experience,projects,education,certifications')
    const facts = buildFacts(doc)
    assert.equal(facts.name, 'Priya Sharma')
    assert.equal(facts.email, 'priya.sharma@example.com')
    assert.equal(facts.experience.length, 2)
    assert.equal(facts.experience[0].title, 'Software Engineer II')
    assert.equal(facts.experience[0].org, 'Razorpay')
    assert.ok(facts.all_skills.includes('Kubernetes') || facts.all_skills.some((s) => /kubernetes/i.test(s)))
    const profile = profileFromResume(latex)
    assert.equal(profile.full_name, 'Priya Sharma')
    assert.equal(profile.current_company, 'Razorpay')
    assert.equal(profile.college, 'National Institute of Technology, Trichy')
    assert.equal(profile.graduation_year, '2021')
  })
})

describe('suggestions', () => {
  test('roles, seniority and locations come from the resume', () => {
    const s = suggestFromResume(parseResumeText(PDF, { wrapped: true }).resume)
    assert.ok(s.roles.includes('Software Engineer'))
    assert.ok(s.roles.includes('Backend Engineer'))
    assert.ok(s.seniority.includes('mid'))
    assert.ok(s.locations.includes('Bengaluru'))
    assert.ok(s.years >= 5 && s.years < 6, String(s.years)) // Jul 2021 to now (Nov 2026)
  })

  test('a student gets intern and new-grad roles', () => {
    const s = suggestFromResume({ ...parseResumeText(DOCX).resume, experience: [] })
    assert.ok(s.seniority.includes('intern') && s.seniority.includes('new_grad'))
  })
})
