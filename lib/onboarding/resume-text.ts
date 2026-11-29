/**
 * Read a resume's plain text (from a PDF, Word file or paste) into structured
 * parts with plain rules: contacts, section headings, dated entries, bullets
 * and skills. It also says how sure it is, so the onboarding cascade only
 * asks the AI when the rules couldn't make sense of the layout.
 *
 * Pure: no I/O. `wrapped` is true for PDF text, where long lines are broken
 * across several lines and must be joined back.
 */
import { extractSkills } from '@/lib/jobs/skills'

export interface ResumeEntry {
  /** Experience: job title. Education: degree. Projects: project name. */
  title: string
  /** Experience: company. Education: school. Projects: tech stack. */
  org: string
  location: string
  dates: string
  bullets: string[]
}

export interface StructuredResume {
  name: string
  headline: string
  email: string
  phone: string
  location: string
  links: string[]
  summary: string
  skills: { category: string; items: string[] }[]
  experience: ResumeEntry[]
  education: ResumeEntry[]
  projects: ResumeEntry[]
  other: { title: string; lines: string[] }[]
}

export const EMPTY_RESUME: StructuredResume = {
  name: '', headline: '', email: '', phone: '', location: '', links: [], summary: '',
  skills: [], experience: [], education: [], projects: [], other: [],
}

type Kind = 'summary' | 'experience' | 'education' | 'skills' | 'projects' | 'other'

const HEADINGS: [Kind, RegExp][] = [
  ['summary', /^(professional |career )?(summary|profile|objective|about( me)?|overview)$/],
  ['experience', /^((work|professional|relevant|industry) )?(experience|employment( history)?|work history|internships?|experience & internships)$/],
  ['education', /^(education|academics?|academic (background|qualifications?)|qualifications?)$/],
  ['skills', /^((technical|core|key|professional) )?(skills|competencies|technologies|tech stack|skills & tools|tools & technologies)$/],
  ['projects', /^((personal|academic|key|selected|side) )?projects$/],
  ['other', /^(certifications?|certificates|licen[cs]es|achievements|awards|honou?rs|publications|activities|extra[- ]?curricular( activities)?|leadership|volunteer(ing)?|positions? of responsibility|languages|interests|hobbies|courses|coursework|training|research)$/],
]

const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?'
const YEAR = '(?:19|20)\\d{2}'
const POINT = `(?:${MONTH}\\s*,?\\s*${YEAR}|\\d{1,2}\\/${YEAR}|${YEAR})`
/** "Jan 2022 – Present", "2019 - 2023", "05/2021 to 08/2022", or a single "May 2024". */
export const DATE_RANGE = new RegExp(`(${POINT}\\s*(?:-|–|—|to|till|until)\\s*(?:${POINT}|present|current|now|ongoing|today)|${POINT})`, 'i')

const BULLET = /^\s*(?:[•●▪▫◦‣∙·○■□➢➤►▶✓✔\-*–—]|o\s(?=[A-Z])|\d{1,2}[.)]\s)\s*/
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/
const PHONE = /(?:\+\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?){2,4}\d{2,5}/
const URL = /\b(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/in|github\.com|gitlab\.com|behance\.net|dribbble\.com|kaggle\.com|leetcode\.com|medium\.com)\/[\w./%-]+|\bhttps?:\/\/[^\s|,]+/gi

const ROLE_WORDS = /\b(engineer|developer|intern|manager|analyst|scientist|designer|consultant|lead|architect|associate|specialist|administrator|officer|executive|head|director|programmer|tester|sde|devops|founder|researcher|assistant|trainee|fellow|technician|coordinator|representative|writer|editor|teacher|tutor|accountant)\b/i
const SCHOOL_WORDS = /\b(university|college|institute|school|academy|iit|nit|iiit|bits|polytechnic|vidyalaya|campus)\b/i
const DEGREE_WORDS = /\b(bachelor|master|b\.?\s?tech|m\.?\s?tech|b\.?\s?e\b|m\.?\s?e\b|b\.?\s?sc|m\.?\s?sc|bca|mca|mba|bba|phd|ph\.d|diploma|degree|hsc|ssc|class (x|xii|10|12)|12th|10th|secondary|intermediate|b\.?\s?com|m\.?\s?com|b\.?\s?a\b|m\.?\s?a\b)\b/i
const LOCATION = /\b(remote|hybrid|bengaluru|bangalore|hyderabad|chennai|mumbai|pune|delhi|new delhi|gurugram|gurgaon|noida|kolkata|ahmedabad|kochi|coimbatore|jaipur|chandigarh|indore|vizag|visakhapatnam|vijayawada|trivandrum|thiruvananthapuram|mysore|mysuru|london|new york|san francisco|seattle|singapore|dubai|berlin|toronto|sydney|india|usa|united states|uk|canada|germany)\b/i

const clean = (s: string) => s.replace(/\s+/g, ' ').trim()

export function headingKind(line: string): Kind | null {
  // PDF layouts can put a stray right-column date on a heading's line: read the first column only.
  const first = line.split(/\s{3,}|\t+/).map((x) => x.trim()).filter(Boolean)[0] ?? ''
  const t = clean(first).replace(/[:|•\-–—_=*#]+$/g, '').replace(/^[#*\s]+/, '').trim().toLowerCase()
  if (!t || t.length > 40) return null
  for (const [kind, re] of HEADINGS) if (re.test(t)) return kind
  return null
}

/** Split a layout line into parts on runs of 3+ spaces, tabs or " | ". */
function parts(line: string): string[] {
  return line.split(/\s{3,}|\t+|\s+\|\s+|\s+•\s+|\s+·\s+/).map(clean).filter(Boolean)
}

/** The header block: name, headline and contacts. */
function readHeader(lines: string[], out: StructuredResume): void {
  const text = lines.join('\n')
  out.email = EMAIL.exec(text)?.[0] ?? ''
  const links = text.match(URL) ?? []
  out.links = [...new Set(links.map((l) => l.replace(/[.,;)]+$/, '')))].slice(0, 6)
  for (const l of lines) {
    const withoutUrls = l.replace(URL, ' ').replace(EMAIL, ' ')
    const m = PHONE.exec(withoutUrls)
    if (m && m[0].replace(/\D/g, '').length >= 10) {
      out.phone = clean(m[0])
      break
    }
  }
  const plainParts = lines.flatMap(parts).filter((p) => !EMAIL.test(p) && !/https?:|www\.|\.com\//i.test(p) && !(PHONE.test(p) && p.replace(/\D/g, '').length >= 10))
  const nameLine = plainParts.find((p) => /^[A-Za-z][A-Za-z .'-]{1,60}$/.test(p) && p.split(' ').length <= 5)
  out.name = nameLine ? clean(nameLine) : ''
  const rest = plainParts.filter((p) => p !== nameLine)
  out.location = rest.find((p) => LOCATION.test(p) && p.length <= 60) ?? ''
  out.headline = rest.find((p) => p !== out.location && ROLE_WORDS.test(p) && p.length <= 80) ?? ''
}

interface Block {
  head: string[]
  bullets: string[]
}

/**
 * Group a section's lines into entries: header lines, then bullets. A new
 * entry starts when a header line follows bullets, or a dated line appears.
 */
function blocks(lines: string[], wrapped: boolean): Block[] {
  const out: Block[] = []
  let cur: Block | null = null
  let lastWasBullet = false
  for (const raw of lines) {
    const line = clean(raw)
    if (!line) continue
    const isBullet = BULLET.test(raw)
    const dated = DATE_RANGE.test(line)
    if (isBullet) {
      if (!cur) cur = { head: [], bullets: [] }
      if (!out.includes(cur)) out.push(cur)
      cur.bullets.push(clean(raw.replace(BULLET, '')))
      lastWasBullet = true
      continue
    }
    // A wrapped PDF line continues the bullet above it.
    if (lastWasBullet && cur && wrapped && !dated && (/^[a-z(,&]/.test(line) || !/[.!?]$/.test(cur.bullets[cur.bullets.length - 1]))) {
      if (!(ROLE_WORDS.test(line) && line.length < 70) && !SCHOOL_WORDS.test(line)) {
        cur.bullets[cur.bullets.length - 1] += ` ${line}`
        continue
      }
    }
    // A long sentence under an entry header is a bullet without a marker (Word lists).
    if (cur && cur.head.length && !dated && line.length > 70 && /\s/.test(line) && (lastWasBullet || cur.head.length >= 2 || cur.head.some((h) => DATE_RANGE.test(h)))) {
      cur.bullets.push(line)
      lastWasBullet = true
      continue
    }
    if (!cur || lastWasBullet || (dated && cur.head.some((h) => DATE_RANGE.test(h)))) {
      cur = { head: [], bullets: [] }
      out.push(cur)
    }
    cur.head.push(raw.trim())
    lastWasBullet = false
  }
  return out.filter((b) => b.head.length || b.bullets.length)
}

/** Turn a block's header lines into title / org / location / dates. */
function entryOf(b: Block, kind: 'experience' | 'education' | 'projects'): ResumeEntry {
  let dates = ''
  let location = ''
  const bits: string[] = []
  for (const line of b.head) {
    for (let p of parts(line)) {
      const d = DATE_RANGE.exec(p)
      if (d && !dates) {
        dates = clean(d[0]).replace(/\s*(-|–|—|to)\s*/i, ' -- ')
        p = clean(p.replace(d[0], '').replace(/[(),|]+$/, '').replace(/^[(),|-]+/, ''))
      }
      if (!p) continue
      // "Title at Company", "Title — Company"; for jobs also "Title, Company". Schools keep their commas.
      const splitter = kind === 'education' ? /\s+(?:—|–|@)\s+/ : /\s+(?:—|–|@|\bat\b)\s+|,\s+(?=[A-Z])/
      for (const piece of p.split(splitter)) {
        const q = clean(piece)
        if (!q) continue
        if (!location && LOCATION.test(q) && q.length <= 40 && !ROLE_WORDS.test(q) && !SCHOOL_WORDS.test(q)) location = q
        else bits.push(q)
      }
    }
  }
  let title = ''
  let org = ''
  if (kind === 'experience') {
    title = bits.find((x) => ROLE_WORDS.test(x)) ?? bits[1] ?? bits[0] ?? ''
    org = bits.find((x) => x !== title) ?? ''
  } else if (kind === 'education') {
    org = bits.find((x) => SCHOOL_WORDS.test(x)) ?? bits[0] ?? ''
    title = bits.find((x) => x !== org && DEGREE_WORDS.test(x)) ?? bits.find((x) => x !== org) ?? ''
  } else {
    title = bits[0] ?? ''
    org = bits.slice(1).join(', ')
  }
  return { title, org, location, dates, bullets: b.bullets }
}

function readSkills(lines: string[]): StructuredResume['skills'] {
  const groups: StructuredResume['skills'] = []
  const loose: string[] = []
  for (const raw of lines) {
    const line = clean(raw.replace(BULLET, ''))
    if (!line) continue
    const m = /^([A-Za-z][A-Za-z &/+.-]{1,40}?)\s*[:\-–]\s+(.+)$/.exec(line)
    const items = (m ? m[2] : line).split(/\s*[,;|•·]\s*/).map(clean).filter((x) => x && x.length <= 50)
    if (m && items.length) groups.push({ category: clean(m[1]), items })
    else loose.push(...items)
  }
  if (loose.length) groups.push({ category: 'Skills', items: [...new Set(loose)] })
  return groups
}

export interface ParseResult {
  resume: StructuredResume
  /** 0–1: how complete the rules' reading is. */
  confidence: number
  /** What the rules couldn't find, for the confirm screen. */
  missing: string[]
}

export function parseResumeText(text: string, opts: { wrapped?: boolean } = {}): ParseResult {
  const wrapped = opts.wrapped ?? false
  const lines = text.replace(/\r/g, '').replace(/\f/g, '\n').split('\n')
  const out: StructuredResume = structuredClone(EMPTY_RESUME)

  // Split into the header (before the first heading) and sections.
  const sections: { kind: Kind; title: string; lines: string[] }[] = []
  const header: string[] = []
  for (const line of lines) {
    const kind = headingKind(line)
    if (kind) sections.push({ kind, title: clean(line.split(/\s{3,}|\t+/).filter((x) => x.trim())[0] ?? line).replace(/[:]+$/, ''), lines: [] })
    else if (sections.length) sections[sections.length - 1].lines.push(line)
    else if (line.trim()) header.push(line)
  }
  readHeader(header.slice(0, 8), out)
  if (!out.email) out.email = EMAIL.exec(text)?.[0] ?? ''

  for (const s of sections) {
    if (s.kind === 'summary') out.summary = clean([out.summary, ...s.lines].join(' '))
    else if (s.kind === 'skills') out.skills.push(...readSkills(s.lines))
    else if (s.kind === 'other') out.other.push({ title: s.title, lines: blocks(s.lines, wrapped).flatMap((b) => [...b.head.map(clean), ...b.bullets]) })
    else {
      const entries = blocks(s.lines, wrapped).map((b) => entryOf(b, s.kind as 'experience' | 'education' | 'projects'))
      const real = entries.filter((e) => e.title || e.org)
      if (s.kind === 'experience') out.experience.push(...real)
      if (s.kind === 'education') out.education.push(...real)
      if (s.kind === 'projects') out.projects.push(...real)
    }
  }

  // Skills the dictionary recognises anywhere, if the resume has no skills section.
  if (!out.skills.length) {
    const found = extractSkills(text)
    if (found.length) out.skills.push({ category: 'Skills', items: found })
  }

  const missing: string[] = []
  if (!out.name) missing.push('name')
  if (!out.email) missing.push('email')
  if (!out.experience.length && !out.education.length) missing.push('experience or education')
  if (!out.skills.length) missing.push('skills')
  const datedEntries = [...out.experience, ...out.education].filter((e) => e.dates).length
  const entries = out.experience.length + out.education.length
  const confidence =
    (out.name ? 0.15 : 0) +
    (out.email ? 0.15 : 0) +
    (entries ? 0.25 : 0) +
    (entries && datedEntries / entries >= 0.6 ? 0.15 : 0) +
    (out.skills.length ? 0.15 : 0) +
    (sections.length >= 3 ? 0.15 : sections.length ? 0.05 : 0)
  return { resume: out, confidence: Math.round(confidence * 100) / 100, missing }
}
