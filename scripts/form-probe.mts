/**
 * Read-only probe: open one live job form per board with the app's own
 * adapter and extractor, and list what the extractor saw and what it missed.
 * Never types, clicks Next, or submits.
 *
 *   node --experimental-strip-types --no-warnings --import ./scripts/ts-resolve.mjs scripts/form-probe.mts [board ...]
 *   board = greenhouse:stripe | lever:meesho | ashby:openai | url:https://...
 */
import { chromium } from 'playwright'

import { adapterFor, loginRequired, robotCheckOnForm } from '@/lib/apply/adapters'
import { comboboxOptions, extractFields, fillField, readField } from '@/lib/apply/extract'
import { resolveField } from '@/lib/apply/resolve'
import type { ResolveContext } from '@/lib/apply/resolve'
import { applyUrlFor } from '@/lib/jobs/ats'
import { DEFAULTS } from '@/lib/server/settings'

/** A made-up applicant, so the probe shows what would be answered without touching real data. */
const DEMO: ResolveContext = {
  profile: {
    full_name: 'Asha Demo Rao', email: 'asha@example.com', phone: '+91 90000 00000', current_location: 'Hyderabad, Telangana, India',
    linkedin: 'https://linkedin.com/in/demo', github: 'https://github.com/demo', current_company: 'Demo Labs', current_role: 'Software Engineer',
    experience_years: '3', degree: 'B.Tech Computer Science', college: 'Demo Institute of Technology', graduation_year: '2021',
  },
  answers: { ...DEFAULTS.apply_answers, authorized_india: 'Yes', sponsorship_now: 'No', sponsorship_future: 'No', notice_period: '1 month', hear_about: 'LinkedIn', relocation: 'Yes' },
  bank: [], mappings: [], atsType: 'custom', resumePdf: 'C:/demo/resume.pdf', resumeFileName: 'Asha_Rao_Resume.pdf',
}

const FILL = process.argv.includes('--fill')
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

async function jobUrl(spec: string): Promise<{ type: string; url: string } | null> {
  const [type, token] = [spec.slice(0, spec.indexOf(':')), spec.slice(spec.indexOf(':') + 1)]
  if (type === 'url') return { type: 'custom', url: token }
  const get = async (u: string) => (await fetch(u, { headers: { 'user-agent': UA } })).json()
  if (type === 'greenhouse') {
    const j = await get(`https://boards-api.greenhouse.io/v1/boards/${token}/jobs`)
    const job = j.jobs?.find((x: { location?: { name?: string } }) => /india|bengaluru|bangalore|hyderabad|pune|remote/i.test(x.location?.name || '')) ?? j.jobs?.[0]
    return job ? { type, url: job.absolute_url } : null
  }
  if (type === 'lever') {
    const j = await get(`https://api.lever.co/v0/postings/${token}?mode=json&limit=5`)
    return j?.[0] ? { type, url: j[0].hostedUrl } : null
  }
  if (type === 'ashby') {
    const j = await get(`https://api.ashbyhq.com/posting-api/job-board/${token}`)
    return j.jobs?.[0] ? { type, url: j.jobs[0].jobUrl } : null
  }
  if (type === 'workable') {
    const j = await get(`https://apply.workable.com/api/v1/widget/accounts/${token}`)
    return j.jobs?.[0] ? { type, url: j.jobs[0].url } : null
  }
  return null
}

/** Visible interactive things that aren't plain inputs the extractor reads. */
const MISSED = `(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' }
  const out = []
  const txt = (el) => (el.innerText || el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim().slice(0, 50)
  const q = (el) => { let p = el.parentElement; for (let i = 0; i < 6 && p; i++, p = p.parentElement) { const l = p.querySelector('label, legend, [class*="label"], [class*="question"]'); if (l && !l.contains(el) && l.innerText.trim()) return l.innerText.replace(/\\s+/g, ' ').trim().slice(0, 70) } return '' }
  for (const el of document.querySelectorAll('[role=radio],[role=checkbox],[role=switch],[role=listbox],[role=combobox]:not(input),[contenteditable=true],button[aria-pressed]')) {
    if (el.matches('input,select,textarea') || !vis(el)) continue
    out.push((el.getAttribute('role') || el.tagName.toLowerCase()) + ' "' + txt(el) + '" in "' + q(el) + '"')
  }
  // Yes/No made of plain buttons.
  for (const b of document.querySelectorAll('button')) {
    if (b.hasAttribute('data-aa-id') || !vis(b) || !/^(yes|no)$/i.test((b.innerText || '').trim())) continue
    out.push('button "' + b.innerText.trim() + '" in "' + q(b) + '"')
  }
  return out.slice(0, 40)
})()`

async function main() {
  const specs = process.argv.slice(2).filter((a) => a !== '--fill')
  const browser = await chromium.launch({ headless: true })
  const report: string[] = []
  for (const spec of specs) {
    let line = `\n=== ${spec}`
    try {
      const j = await jobUrl(spec)
      if (!j) { report.push(`${line}: no job found`); continue }
      const url = applyUrlFor(j.type, j.url)
      line += `\n${url}`
      const ctx = await browser.newContext({ userAgent: UA, viewport: { width: 1366, height: 900 } })
      const page = await ctx.newPage()
      const adapter = adapterFor(j.type, url)
      const formPage = await adapter.open(page, url)
      line += `\nadapter=${adapter.type} landed=${formPage.url()}`
      line += `\nloginRequired=${await loginRequired(formPage)}`
      const fields = await extractFields(formPage, 0)
      line += `\nfields=${fields.length}`
      for (const f of fields) {
        // Opening a dropdown to read it is what a person does; nothing is chosen.
        if (f.kind === 'combobox') f.options = await comboboxOptions(formPage, f)
        const a = resolveField(f, { ...DEMO, atsType: adapter.type })
        const ans = a.needs_you ? `NEEDS YOU (${a.note})` : a.value === null || a.value === '' ? `blank${a.note ? ` (${a.note})` : ''}` : `= ${JSON.stringify(a.value).slice(0, 50)} [${a.source}]`
        line += `\n  [${f.kind}${f.required ? '*' : ''}${f.options.length ? ` ${f.options.length}opt` : ''}] ${f.label.slice(0, 70)}${f.options.length && f.options.length <= 5 ? ` {${f.options.join(' | ').slice(0, 70)}}` : ''}\n      -> ${ans}`
        // --fill: put the demo answer into the live form (never Next/Submit),
        // then read back what the page shows.
        if (FILL && f.kind !== 'file' && !a.needs_you && a.value !== null && a.value !== '') {
          const ok = await fillField(formPage, f, a.value, 0).catch((e) => `ERR ${(e as Error).message.split('\n')[0].slice(0, 60)}`)
          line += `   filled=${ok} page="${(await readField(formPage, f)).slice(0, 50)}"`
        }
      }
      line += `\nrobotCheck=${await robotCheckOnForm(formPage)}`
      const missed = (await formPage.evaluate(MISSED).catch(() => [])) as string[]
      for (const fr of formPage.frames().slice(1)) missed.push(...((await fr.evaluate(MISSED).catch(() => [])) as string[]))
      line += `\nmissed=${missed.length}`
      for (const m of missed) line += `\n  ! ${m}`
      await ctx.close()
    } catch (e) {
      line += `\nERROR ${(e as Error).message.split('\n')[0]}`
    }
    report.push(line)
    console.log(line)
  }
  await browser.close()
}

void main()
