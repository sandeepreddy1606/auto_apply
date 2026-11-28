/**
 * Form extraction and filling inside the page.
 *
 * `EXTRACT_SCRIPT` runs in the browser: it walks visible form controls,
 * resolves each one's human label (label[for], wrapping label, aria-labelledby,
 * aria-label, legend/fieldset, nearby text), tags it with data-aa-id, and
 * returns a serializable field list. Radio and checkbox groups become one field.
 */
import type { Locator, Page } from 'playwright'

import { frames } from './adapters'
import { matchOption, pickPlace } from './resolve'

import type { AnswerValue, FormField } from '@/lib/types'

export const EXTRACT_SCRIPT = `((prefix) => {
  const labelVisible = (el) => {
    const lab = (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]')) || el.closest('label')
    return !!(lab && lab.getBoundingClientRect().width > 0)
  }
  const visible = (el) => {
    if (!el || !(el instanceof Element)) return false
    const type = (el.getAttribute('type') || '').toLowerCase()
    // Resume uploads are often hidden behind a styled "Attach" button.
    if (type === 'file') {
      const fst = getComputedStyle(el)
      const fr = el.getBoundingClientRect()
      if (fst.display !== 'none' && fst.visibility !== 'hidden' && (fr.width > 0 || fr.height > 0)) return true
      const hint = [el.id, el.name, el.getAttribute('aria-label'), el.getAttribute('accept'), (el.closest('label, div, fieldset') || {}).innerText]
        .join(' ').slice(0, 400)
      return /resume|cv|curriculum|cover|attach|upload|pdf|document/i.test(hint)
    }
    const st = getComputedStyle(el)
    // Styled radios/checkboxes hide the real input behind a visible label.
    if (st.display === 'none' || st.visibility === 'hidden') return (type === 'radio' || type === 'checkbox') && labelVisible(el)
    const r = el.getBoundingClientRect()
    if (r.width === 0 && r.height === 0) return labelVisible(el)
    return true
  }
  const clean = (s) => (s || '').replace(/\\s+/g, ' ').replace(/\\*+\\s*$/, '').trim()
  const textOf = (el) => clean(el ? el.innerText || el.textContent || '' : '')
  const labelFor = (el) => {
    if (el.id) {
      const l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]')
      if (l && textOf(l)) return textOf(l)
    }
    const wrap = el.closest('label')
    if (wrap && textOf(wrap)) return textOf(wrap)
    const lb = el.getAttribute('aria-labelledby')
    if (lb) {
      const t = lb.split(/\\s+/).map((id) => textOf(document.getElementById(id))).join(' ').trim()
      if (t) return t
    }
    if (el.getAttribute('aria-label')) return clean(el.getAttribute('aria-label'))
    const fs = el.closest('fieldset')
    if (fs && fs.querySelector('legend')) return textOf(fs.querySelector('legend'))
    // Walk up to a container that has text besides the control itself.
    let p = el.parentElement
    for (let i = 0; i < 5 && p; i++, p = p.parentElement) {
      const lab = p.querySelector('label, legend, .label, [class*="label"], [class*="question"], h3, h4')
      if (lab && !lab.contains(el) && textOf(lab)) return textOf(lab)
    }
    return clean(el.getAttribute('placeholder') || el.name || '')
  }
  const requiredOf = (el, label) =>
    el.required || el.getAttribute('aria-required') === 'true' || /\\*\\s*$/.test(label) ||
    !!(el.closest('[class*="required"]')) || /\\(required\\)/i.test(label)
  const fields = []
  let n = 0
  const seenGroups = new Set()
  const ctrls = document.querySelectorAll('input, textarea, select, [role="combobox"]')
  for (const el of ctrls) {
    const tag = el.tagName.toLowerCase()
    const type = (el.getAttribute('type') || (tag === 'input' ? 'text' : tag)).toLowerCase()
    if (['hidden', 'submit', 'button', 'reset', 'image', 'search'].includes(type)) continue
    if (el.disabled || el.readOnly && type !== 'file') continue
    if (!visible(el)) continue
    if (el.closest('[aria-hidden="true"]')) continue
    if ((type === 'radio' || type === 'checkbox') && el.name) {
      const group = document.querySelectorAll('input[name="' + CSS.escape(el.name) + '"]')
      if (group.length > 1) {
        if (seenGroups.has(el.name)) continue
        seenGroups.add(el.name)
        const id = prefix + (++n)
        const opts = []
        group.forEach((g) => { g.setAttribute('data-aa-id', id); opts.push(labelFor(g) || g.value) })
        const fs = el.closest('fieldset')
        let q = fs && fs.querySelector('legend') ? textOf(fs.querySelector('legend')) : ''
        if (!q) {
          let p = el.parentElement
          for (let i = 0; i < 6 && p && !q; i++, p = p.parentElement) {
            const lab = p.querySelector('legend, .label, [class*="label"], [class*="question"], h3, h4, label:not([for])')
            if (lab && !Array.from(group).some((g) => lab.contains(g)) && textOf(lab)) q = textOf(lab)
          }
        }
        fields.push({ id, kind: type, input_type: type, label: q || el.name, name: el.name,
          required: Array.from(group).some((g) => g.required) || /\\*\\s*$/.test(q), options: opts,
          max_length: null, multiple: type === 'checkbox', step: 0 })
        continue
      }
    }
    const id = prefix + (++n)
    el.setAttribute('data-aa-id', id)
    let label = labelFor(el)
    // Upload boxes are often labelled by their button ("Attach", "Upload
    // file"): use the group's own heading (Resume/CV, Cover Letter) instead,
    // so a cover-letter box is never mistaken for the resume.
    // Only labels that are nothing but a button's words ("Attach", "Upload
    // file"), never a real one like "Upload your resume".
    const GENERIC_FILE = /^(attach|attach file|upload|upload file|upload a file|choose file|choose a file|select file|browse|browse files|drop files? here|or drag.*|drag and drop.*|enter manually|paste|type it|dropbox|google drive|or)\\.?$/i
    if (type === 'file' && (!label || GENERIC_FILE.test(label))) {
      let better = ''
      let p = el.parentElement
      for (let i = 0; i < 5 && p && !better; i++, p = p.parentElement) {
        // A heading-like label first (id="upload-label-resume"), then any label.
        for (const sel of ['[id*="label"], legend, h3, h4, [class*="label"]', 'label']) {
          for (const c of p.querySelectorAll(sel)) {
            const t = textOf(c)
            if (t && !c.contains(el) && !GENERIC_FILE.test(t) && t.length < 80) { better = t; break }
          }
          if (better) break
        }
      }
      const human = (el.id || el.name || '').replace(/^_?systemfield_/, '').replace(/[_-]+/g, ' ').trim()
      label = better || human || label
    }
    let kind = 'text'
    let options = []
    if (tag === 'textarea') kind = 'textarea'
    else if (tag === 'select') { kind = 'select'; options = Array.from(el.options).map((o) => clean(o.textContent)).filter(Boolean) }
    else if (type === 'file') kind = 'file'
    else if (type === 'checkbox') kind = 'checkbox'
    else if (type === 'radio') kind = 'radio'
    else if (type === 'date') kind = 'date'
    else if (el.getAttribute('role') === 'combobox' || el.getAttribute('aria-autocomplete') === 'list') kind = 'combobox'
    if (kind === 'checkbox') options = [label]
    const ml = Number(el.getAttribute('maxlength'))
    fields.push({ id, kind, input_type: type, label, name: el.name || el.id || '', required: requiredOf(el, label), options,
      max_length: ml > 0 ? ml : null, multiple: !!el.multiple, step: 0 })
  }
  // Yes/No answered with plain buttons (Ashby): two or three buttons side by
  // side, read as one radio question.
  const YN = /^(yes|no|n\\/a|not applicable)$/i
  const seenQ = new Set()
  for (const b of document.querySelectorAll('button')) {
    if (b.hasAttribute('data-aa-id') || !visible(b) || !/^(yes|no)$/i.test(textOf(b))) continue
    const group = b.parentElement ? Array.from(b.parentElement.querySelectorAll(':scope > button')) : []
    if (group.length < 2 || group.length > 3 || !group.every((g) => YN.test(textOf(g)))) continue
    let lab = null
    let p = b.parentElement
    for (let i = 0; i < 6 && p && !lab; i++, p = p.parentElement) {
      const l = p.querySelector('label, legend, [class*="label"], [class*="question"], h3, h4')
      if (l && !group.some((g) => l.contains(g)) && textOf(l)) lab = l
    }
    const q = lab ? textOf(lab) : ''
    if (q && seenQ.has(q)) { group.forEach((g) => g.setAttribute('data-aa-id', 'dup')); continue }
    seenQ.add(q)
    const id = prefix + (++n)
    group.forEach((g) => g.setAttribute('data-aa-id', id))
    const raw = lab ? (lab.innerText || '') : ''
    const required = /\\*/.test(raw) || !!(lab && /required/i.test(lab.className || '')) || !!b.closest('[class*="required"]')
    fields.push({ id, kind: 'radio', input_type: 'buttons', label: q || 'Yes or no', name: '', required, options: group.map(textOf),
      max_length: null, multiple: false, step: 0 })
  }
  return fields
})`

export async function extractFields(page: Page, step: number): Promise<FormField[]> {
  // Ids are prefixed with the step (and frame) so fields never collide.
  const out: FormField[] = []
  const all = frames(page)
  for (let i = 0; i < all.length; i++) {
    const prefix = i === 0 ? `s${step}f` : `s${step}i${i}f`
    const raw = (await all[i].evaluate(`${EXTRACT_SCRIPT}(${JSON.stringify(prefix)})`).catch(() => [])) as FormField[]
    out.push(...raw.map((f) => ({ ...f, step, label: f.label.slice(0, 300) })))
  }
  return out
}

const sel = (id: string) => `[data-aa-id="${id}"]`

/** The field's controls, wherever they are (the page or an embedded form frame). */
async function locate(page: Page, id: string): Promise<Locator> {
  for (const f of frames(page)) {
    const loc = f.locator(sel(id))
    if (await loc.count().catch(() => 0)) return loc
  }
  return page.locator(sel(id))
}

/** Index of the option whose label matches: exact first, then "starts with". */
async function pickOption(loc: Locator, want: string): Promise<number> {
  const n = await loc.count()
  const labels: string[] = []
  for (let i = 0; i < n; i++) {
    labels.push(
      (await loc.nth(i).evaluate((el) => {
        if (el.tagName === 'BUTTON') return (el as HTMLElement).innerText.trim()
        const id = (el as HTMLInputElement).id
        const l = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : el.closest('label')
        return ((l as HTMLElement | null)?.innerText || (el as HTMLInputElement).value || '').trim()
      })).toLowerCase().replace(/\s+/g, ' '),
    )
  }
  const w = want.toLowerCase().replace(/\s+/g, ' ').trim()
  const exact = labels.indexOf(w)
  if (exact >= 0) return exact
  // "No" must not tick "Not applicable": a prefix only counts at a word boundary.
  return labels.findIndex((l) => l.startsWith(w) && !/[a-z0-9]/.test(l.charAt(w.length)))
}

/** Put one answer into the page. Returns true when the value is in place. */
export async function fillField(page: Page, field: FormField, value: AnswerValue, typingDelayMs: number): Promise<boolean> {
  if (value === null || value === '') return false
  const loc = await locate(page, field.id)
  switch (field.kind) {
    case 'file': {
      await loc.first().setInputFiles(String(value))
      return true
    }
    case 'select': {
      await loc.first().selectOption({ label: String(value) }).catch(async () => {
        await loc.first().selectOption(String(value))
      })
      return true
    }
    case 'radio': {
      const i = await pickOption(loc, String(value))
      if (i < 0) return false
      // Button-style choices (Ashby Yes/No) are clicked, not checked.
      if (field.input_type === 'buttons') await loc.nth(i).click()
      else await loc.nth(i).check({ force: true })
      return true
    }
    case 'checkbox': {
      if (typeof value === 'boolean') {
        if (value) await loc.first().check({ force: true })
        else await loc.first().uncheck({ force: true })
        return true
      }
      const wanted = (Array.isArray(value) ? value : [String(value)]).map((v) => v.toLowerCase())
      const n = await loc.count()
      let any = false
      for (let i = 0; i < n; i++) {
        const c = loc.nth(i)
        const lab = (await c.evaluate((el) => {
          const id = (el as HTMLInputElement).id
          const l = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : el.closest('label')
          return ((l as HTMLElement | null)?.innerText || (el as HTMLInputElement).value || '').trim()
        })).toLowerCase()
        if (wanted.includes(lab)) {
          await c.check({ force: true })
          any = true
        }
      }
      return any
    }
    case 'combobox':
      return pickInCombobox(page, loc.first(), String(Array.isArray(value) ? value[0] : value), typingDelayMs)
    default: {
      const el = loc.first()
      const v = String(value)
      await el.fill('')
      if (v.length <= 120 && typingDelayMs > 0) await el.pressSequentially(v, { delay: typingDelayMs })
      else await el.fill(v)
      // React-controlled inputs sometimes need a blur to commit.
      await el.blur().catch(() => {})
      // A place box that only keeps a picked suggestion (Lever's "Current
      // location") empties itself: pick the matching suggestion instead.
      if (!(await el.inputValue().catch(() => v)) && (await looksLikePlaceBox(el))) return pickSuggestion(page, el, v, typingDelayMs)
      return true
    }
  }
}

// ---------- place boxes with a suggestion list (Lever location, Google Places) ----------

const SUGGESTIONS = '[role="option"], .dropdown-location, .pac-item, [class*="suggestion"] li, [class*="autocomplete"] li, [class*="suggestion-item"]'

async function looksLikePlaceBox(el: Locator): Promise<boolean> {
  const sig = await el
    .evaluate((e) => [e.id, (e as HTMLInputElement).name, e.className, e.getAttribute('aria-autocomplete'), e.getAttribute('placeholder')].join(' '))
    .catch(() => '')
  return /location|city|place|address|autocomplete|list/i.test(sig)
}

/** Type the city, then click the suggestion that is the same place. */
async function pickSuggestion(page: Page, el: Locator, want: string, typingDelayMs: number): Promise<boolean> {
  const city = want.split(',')[0].trim()
  await el.click({ timeout: 4_000 })
  await el.fill('')
  await el.pressSequentially(city, { delay: Math.max(typingDelayMs, 30) })
  const until = Date.now() + 5_000
  while (Date.now() < until) {
    for (const f of frames(page)) {
      const loc = f.locator(SUGGESTIONS)
      const seen = (await loc
        .evaluateAll((els) => els.map((e) => {
          const r = e.getBoundingClientRect()
          return r.width > 0 && r.height > 0 ? ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim() : ''
        }))
        .catch(() => [])) as string[]
      if (!seen.some(Boolean)) continue
      const hit = pickPlace(want, seen.filter(Boolean)) ?? matchOption(want, seen.filter(Boolean))
      if (!hit) return false
      await loc.nth(seen.indexOf(hit)).click({ timeout: 4_000 })
      return true
    }
    await page.waitForTimeout(250)
  }
  return false
}

// ---------- searchable dropdowns (react-select and friends) ----------

interface OptionList {
  loc: Locator
  texts: string[]
}

/**
 * The open dropdown's options: the listbox this control points at
 * (aria-controls / aria-owns), else any visible role=option on the page.
 */
async function visibleOptions(page: Page, el: Locator): Promise<OptionList | null> {
  const ctrl = (await el.getAttribute('aria-controls').catch(() => null)) || (await el.getAttribute('aria-owns').catch(() => null))
  const scoped = ctrl ? `[id="${ctrl.replace(/"/g, '\\"')}"] [role="option"]` : null
  for (const f of frames(page)) {
    for (const selector of scoped ? [scoped, '[role="listbox"] [role="option"]'] : ['[role="listbox"] [role="option"]', '[role="option"]']) {
      const loc = f.locator(selector)
      const seen = (await loc
        .evaluateAll((els) => els.map((e) => {
          const r = e.getBoundingClientRect()
          return { t: ((e as HTMLElement).innerText || e.textContent || '').replace(/\s+/g, ' ').trim(), v: r.width > 0 && r.height > 0 }
        }))
        .catch(() => [])) as { t: string; v: boolean }[]
      if (seen.some((o) => o.v && o.t)) return { loc, texts: seen.map((o) => (o.v ? o.t : '')) }
    }
  }
  return null
}

async function waitOptions(page: Page, el: Locator, ms: number): Promise<OptionList | null> {
  const until = Date.now() + ms
  for (;;) {
    const o = await visibleOptions(page, el)
    if (o || Date.now() >= until) return o
    await page.waitForTimeout(250)
  }
}

/**
 * Open a searchable dropdown and read its options without choosing one.
 * Lists that only show options after you type (city search) return [].
 */
export async function comboboxOptions(page: Page, field: FormField): Promise<string[]> {
  const el = (await locate(page, field.id)).first()
  try {
    await el.scrollIntoViewIfNeeded().catch(() => {})
    await el.click({ timeout: 4_000 })
    const o = await waitOptions(page, el, 1_500)
    return o ? [...new Set(o.texts.filter(Boolean))].slice(0, 300) : []
  } catch {
    return []
  } finally {
    await el.press('Escape').catch(() => {})
  }
}

/**
 * Choose `want` in a searchable dropdown by clicking the option that matches
 * it: first from the list as it opens, then after typing to filter it (for
 * lists that search as you type). Never presses Enter on a guess; when no
 * option matches, the box is cleared and left for you.
 */
async function pickInCombobox(page: Page, el: Locator, want: string, typingDelayMs: number): Promise<boolean> {
  const choose = async (o: OptionList | null): Promise<boolean> => {
    if (!o) return false
    const texts = o.texts.filter(Boolean)
    const hit = matchOption(want, texts) ?? (want.includes(',') ? pickPlace(want, texts) : null)
    if (!hit) return false
    const i = o.texts.indexOf(hit)
    if (i < 0) return false
    await o.loc.nth(i).scrollIntoViewIfNeeded().catch(() => {})
    await o.loc.nth(i).click({ timeout: 4_000 })
    return true
  }
  await el.scrollIntoViewIfNeeded().catch(() => {})
  await el.click({ timeout: 4_000 })
  if (await choose(await waitOptions(page, el, 1_200))) return true
  // Search-as-you-type: filter by the answer (a place: by its city).
  for (const query of want.includes(',') ? [want.slice(0, 40), want.split(',')[0].trim()] : [want.slice(0, 40)]) {
    await el.fill('').catch(() => {})
    await el.pressSequentially(query, { delay: Math.max(typingDelayMs, 25) })
    if (await choose(await waitOptions(page, el, 4_000))) return true
  }
  await el.press('Escape').catch(() => {})
  await el.fill('').catch(() => {})
  return false
}

/** What the page currently holds for a field (read-back verification). */
export async function readField(page: Page, field: FormField): Promise<string> {
  const all = await locate(page, field.id)
  const loc = all.first()
  try {
    if (field.kind === 'select') return await loc.evaluate((el) => (el as HTMLSelectElement).selectedOptions[0]?.textContent?.trim() ?? '')
    if (field.kind === 'combobox') {
      // react-select shows the choice beside the (emptied) search box.
      return await loc.evaluate((el) => {
        for (let p = el.parentElement, i = 0; p && i < 5; p = p.parentElement, i++) {
          const v = p.querySelector('[class*="single-value"], [class*="singleValue"], [class*="multi-value__label"]')
          if (v) return (v as HTMLElement).innerText.trim()
        }
        return (el as HTMLInputElement).value || ''
      })
    }
    if (field.input_type === 'buttons') {
      return await all.evaluateAll((els) =>
        (els as HTMLElement[])
          .filter((e) => e.getAttribute('aria-pressed') === 'true' || /(^|[^a-z])(active|selected|checked)/i.test(e.className))
          .map((e) => e.innerText.trim())
          .join(', '),
      )
    }
    if (field.kind === 'file') return await loc.evaluate((el) => (el as HTMLInputElement).files?.[0]?.name ?? '')
    if (field.kind === 'radio' || field.kind === 'checkbox') {
      return await all.evaluateAll((els) =>
        (els as HTMLInputElement[]).filter((e) => e.checked).map((e) => e.value).join(', '),
      )
    }
    return await loc.inputValue()
  } catch {
    return ''
  }
}
