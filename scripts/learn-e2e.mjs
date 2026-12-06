/**
 * End-to-end check of the interactive DSA with Java course, on a production
 * build and a COPY of a data dir: the course card, the course home, a topic
 * step by step (animation, runnable Java, a check), a problem (wrong, then
 * right, in the in-browser Java), the assessment, mastery, the playground,
 * and phone layouts.
 *
 *   npm run build
 *   node --experimental-strip-types --no-warnings --import ./scripts/ts-resolve.mjs scripts/learn-e2e.mjs <out-dir> <data-dir-to-copy>
 */
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { chromium } from 'playwright'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.resolve(process.argv[2])
fs.mkdirSync(out, { recursive: true })
const source = path.resolve(process.argv[3])
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'aa-learn-e2e-'))
for (const f of fs.readdirSync(source)) if (!['browser-profile', 'logs', 'browser-profile-chrome'].includes(f)) fs.cpSync(path.join(source, f), path.join(data, f), { recursive: true })
const env = { ...process.env, AUTO_APPLY_DATA_DIR: data, AUTO_APPLY_NO_BACKGROUND: '1' }
delete env.DATABASE_URL
const TS = ['--experimental-strip-types', '--no-warnings', '--import', './scripts/ts-resolve.mjs']
const node = (code) => spawnSync(process.execPath, [...TS, '--input-type=module', '-e', code], { cwd: ROOT, env, encoding: 'utf-8' })

const seed = node(`
const a = await import('./lib/server/auth.ts'); const { sql } = await import('./lib/server/db.ts');
const u = await sql.one('SELECT id FROM users ORDER BY id LIMIT 1');
await sql.run('DELETE FROM learn_progress WHERE user_id = ?', [Number(u.id)]).catch(() => {});
await sql.run('DELETE FROM learn_attempts WHERE user_id = ?', [Number(u.id)]).catch(() => {});
await sql.run('DELETE FROM learn_activity WHERE user_id = ?', [Number(u.id)]).catch(() => {});
const s = await a.createSession(Number(u.id), true, { userAgent: 'learn-e2e' }); console.log('TOKEN=' + s.token);
process.exit(0)`)
const token = /TOKEN=(\S+)/.exec(seed.stdout)?.[1]
if (!token) throw new Error(seed.stderr.slice(-800))

const { binarySearch } = await import(`file:///${ROOT.replace(/\\/g, '/')}/content/dsa-java/topics/binary-search.ts`)

const PORT = 9500 + Math.floor(Math.random() * 50)
const API = `http://127.0.0.1:${PORT}`
const srv = spawn(process.execPath, [path.join(ROOT, 'node_modules/next/dist/bin/next'), 'start', '-p', String(PORT), '-H', '127.0.0.1'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] })
let serverLog = ''
srv.stdout.on('data', (d) => (serverLog += d))
srv.stderr.on('data', (d) => (serverLog += d))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
for (let i = 0; i < 160; i++) {
  try { if ((await fetch(`${API}/api/health`)).ok) break } catch {}
  await sleep(500)
}

const results = []
const check = (name, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? `: ${extra}` : ''}`)
const api = async (p) => (await fetch(`${API}${p}`, { headers: { Authorization: `Bearer ${token}` } })).json()
const noSideways = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth <= 1)

/** Replace the code in a CodeMirror editor (select all, then insert the text as one edit). */
async function setCode(pg, sel, code) {
  await pg.click(`${sel} .cm-content`)
  await pg.keyboard.press('Control+A')
  await pg.keyboard.press('Delete')
  await pg.keyboard.insertText(code)
}

let browser
try {
  browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, colorScheme: 'light' })
  await ctx.addCookies([{ name: 'aa_session', value: token, url: API }])
  const pg = await ctx.newPage()
  const errors = []
  pg.on('pageerror', (e) => errors.push(`JS: ${e.message.split('\n')[0]}`))
  pg.on('dialog', (d) => d.accept())

  // ---------- the course card ----------
  await pg.goto(`${API}/courses`, { waitUntil: 'networkidle' })
  await pg.waitForSelector('.lcard')
  const card = await pg.$eval('.lcard', (e) => e.textContent)
  check('the Courses page shows the DSA with Java card first', /Data Structures and Algorithms with Java/.test(card) && /topics completed/.test(card))
  check('no course card shows its stages', !(await pg.$('.cc-route')))
  await pg.screenshot({ path: path.join(out, '1-courses.png'), fullPage: true })

  // ---------- the course home ----------
  await pg.click('.lcard .cc-open')
  await pg.waitForURL(/\/learn\/dsa-java$/)
  await pg.waitForSelector('.lh-continue h2')
  check('the home says what to start with', /Binary search/.test(await pg.$eval('.lh-continue', (e) => e.textContent)))
  const modules = await pg.$$eval('.lh-module', (els) => els.length)
  check('the curriculum lists every module, in parts', modules >= 25 && (await pg.$$('.lh-part')).length === 5, String(modules))
  check('topics not written yet are marked, not openable', Boolean(await pg.$('.lh-topic.planned:disabled')))
  await pg.screenshot({ path: path.join(out, '2-home.png'), fullPage: true })

  // ---------- a topic, step by step ----------
  await pg.click('.lh-continue .hero-btn')
  await pg.waitForURL(/\/learn\/dsa-java\/binary-search/)
  await pg.waitForSelector('.lt-goals')
  check('step 1 shows objectives and prerequisites', (await pg.$$('.lt-goals li')).length >= 5)
  await pg.screenshot({ path: path.join(out, '3-topic.png') })
  await pg.click('.lt-nav .btn.primary')
  await pg.waitForSelector('.lc-viz')
  // The animation: step forward, and the running Java line is highlighted.
  const say1 = await pg.$eval('.lc-viz-say', (e) => e.textContent)
  await pg.click('.lc-vbtn[aria-label="Next step"]')
  await pg.click('.lc-vbtn[aria-label="Next step"]')
  const say3 = await pg.$eval('.lc-viz-say', (e) => e.textContent)
  await pg.waitForSelector('.lc-viz-code .cm-run-line', { timeout: 15000 })
  check('the animation steps, explains, and highlights the running Java line', say1 !== say3 && /lo = 6/.test(say3), say3)
  await pg.fill('.lc-viz-input input[aria-label="The array, comma separated"]', '1, 5, 9, 13, 17, 21, 25')
  await pg.fill('.lc-viz-input input[aria-label="Target"]', '21')
  await pg.click('.lc-viz-input button[type=submit]')
  await pg.click('.lc-vbtn[aria-label="Play"]')
  await pg.waitForFunction(() => /found it at index 5/.test(document.querySelector('.lc-viz-say')?.textContent ?? ''), null, { timeout: 30000 })
  check('your own input plays to the end', true)
  await pg.screenshot({ path: path.join(out, '4-viz.png') })
  await pg.click('.lt-nav .btn.primary') // logic
  await pg.click('.lt-nav .btn.primary') // java
  await pg.waitForSelector('.lc-java')
  await pg.click('.lc-java >> nth=0 >> button:has-text("Run")')
  await pg.waitForSelector('.lc-out', { timeout: 60000 })
  const outText = await pg.$eval('.lc-out', (e) => e.textContent)
  check('a lesson’s Java runs in the browser and prints the right output', /7\s*0\s*11\s*-1/.test(outText.replace(/\s+/g, ' ')) || outText.includes('7\n0\n11\n-1'), outText.slice(0, 120))
  await pg.screenshot({ path: path.join(out, '5-java.png') })
  await pg.click('.lt-nav .btn.primary') // dry run
  await pg.waitForSelector('.lc-table.trace')
  await pg.fill('.lc-quiz-out input', '3')
  await pg.click('.lc-quiz button:has-text("Check")')
  await pg.waitForSelector('.lc-quiz.right')
  check('a quick check is graded (right answer)', true)
  for (let i = 0; i < 2; i++) await pg.click('.lt-nav .btn.primary') // complexity, practise
  await pg.waitForSelector('.lc-quiz')
  await pg.click('.lc-quiz >> nth=0 >> .lc-opt >> nth=2')
  await pg.click('.lc-quiz >> nth=0 >> button:has-text("Check")')
  await pg.waitForSelector('.lc-quiz.wrong')
  check('a wrong answer explains why', /mid = 4/.test(await pg.$eval('.lc-quiz.wrong', (e) => e.textContent)))
  await pg.click('.lt-nav .btn.primary') // problems
  await pg.waitForSelector('.lt-problems')
  check('the problems are listed easy to hard', (await pg.$$('.lt-problems li')).length === binarySearch.problems.length)

  // ---------- a problem ----------
  await pg.click('.lt-problems li >> nth=0 >> button')
  await pg.waitForSelector('.lp-right .cm-content')
  const find = binarySearch.problems[0]
  await setCode(pg, '.lp-right', find.approaches[1].code.replace('return -1;\n    }\n}', 'return 0;\n    }\n}'))
  await pg.click('.lp-toolbar button:has-text("Submit")')
  await pg.waitForSelector('.lp-result', { timeout: 90000 })
  const wrong = await pg.$eval('.lp-result', (e) => e.textContent)
  check('a wrong solution is caught, with the failing test shown', /Wrong answer/.test(wrong) && /expected/.test(wrong), wrong.slice(0, 100))
  await setCode(pg, '.lp-right', find.approaches[1].code.replace('i < nums.length', 'i <= nums.length').replace('int lo = 0, hi = nums.length - 1;', 'int lo = 0, hi = nums.length;'))
  await pg.click('.lp-toolbar button:has-text("Submit")')
  await pg.waitForFunction(() => /Runtime error|Wrong answer/.test(document.querySelector('.lp-result')?.textContent ?? ''), null, { timeout: 90000 })
  const rt = await pg.$eval('.lp-result', (e) => e.textContent)
  check('an out-of-bounds bug is named, in Java terms, with advice', /ArrayIndexOutOfBounds/.test(rt) && /index went past/.test(rt), rt.slice(0, 120))
  await pg.screenshot({ path: path.join(out, '6-problem-error.png') })
  await setCode(pg, '.lp-right', find.approaches[1].code)
  await pg.click('.lp-toolbar button:has-text("Submit")')
  await pg.waitForFunction(() => /Accepted/.test(document.querySelector('.lp-result')?.textContent ?? ''), null, { timeout: 90000 })
  check('a correct solution is accepted on every test', /10 of 10/.test(await pg.$eval('.lp-result', (e) => e.textContent)))
  await pg.screenshot({ path: path.join(out, '7-accepted.png') })
  // Hints open one at a time.
  await pg.click('.lp-tabs button:has-text("Hints")')
  await pg.click('.lp-hints button:has-text("Show hint 1")')
  check('hints open one at a time', (await pg.$$('.lp-hint')).length === 1)

  // The other two problems the assessment needs, solved through the page.
  for (const id of ['bs-insert', 'bs-range']) {
    const p = binarySearch.problems.find((x) => x.id === id)
    await pg.goto(`${API}/learn/dsa-java/binary-search/${id}`, { waitUntil: 'load' })
    await pg.waitForSelector('.lp-right .cm-content')
    await setCode(pg, '.lp-right', p.approaches.at(-1).code)
    await pg.click('.lp-toolbar button:has-text("Submit")')
    await pg.waitForFunction(() => /Accepted/.test(document.querySelector('.lp-result')?.textContent ?? ''), null, { timeout: 90000 })
  }
  check('three problems solved through the page', (await api('/api/learn/dsa-java')).stats.solved === 3)

  // ---------- the assessment and mastery ----------
  await pg.goto(`${API}/learn/dsa-java/binary-search?step=master`, { waitUntil: 'load' })
  await pg.waitForSelector('.lt-quiz-list .lc-quiz')
  const before = await api('/api/learn/dsa-java')
  check('not mastered before the assessment (reading and solving aren’t enough)', !before.topics['binary-search'].mastered)
  for (const [i, q] of binarySearch.assessment.quiz.entries()) {
    const card = `.lt-quiz-list .lc-quiz >> nth=${i}`
    if (q.kind === 'choice') await pg.click(`${card} >> .lc-opt >> nth=${q.answer}`)
    else if (q.kind === 'multi') for (const a of q.answers) await pg.click(`${card} >> .lc-opt >> nth=${a}`)
    else if (q.kind === 'output') await pg.fill(`${card} >> input`, q.answer)
  }
  await pg.click('.lt-assess > .btn.primary')
  await pg.waitForSelector('.lt-result')
  check('the assessment is graded on the server: 100%', /100% · Passed/.test(await pg.$eval('.lt-result', (e) => e.textContent)))
  // The remaining lesson steps (the evaluate step), then mastery.
  for (const step of ['understand', 'visual', 'logic', 'java', 'dryrun', 'complexity', 'practise', 'evaluate']) {
    await fetch(`${API}/api/learn/dsa-java/events`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'step', topic: 'binary-search', step }) })
  }
  const after = await api('/api/learn/dsa-java')
  check('mastered once every piece of evidence is in', after.topics['binary-search'].mastered && after.stats.mastered === 1, JSON.stringify(after.topics['binary-search'].missing))
  check('the first review is scheduled', Boolean(after.rows['binary-search'].nextReviewAt))
  await pg.goto(`${API}/learn/dsa-java`, { waitUntil: 'networkidle' })
  await pg.waitForSelector('.lh-stats')
  const home = await pg.$eval('.lh', (e) => e.textContent)
  check('the home shows mastery, solved problems and badges', /Mastered/.test(home) && /First topic mastered/.test(home) && /First solve/.test(home))
  await pg.screenshot({ path: path.join(out, '8-home-after.png'), fullPage: true })

  // ---------- the playground ----------
  await pg.goto(`${API}/learn/dsa-java/playground`, { waitUntil: 'load' })
  await pg.click('.lc-java button:has-text("Run")')
  await pg.waitForSelector('.lc-out', { timeout: 60000 })
  check('the playground runs Java', /Sorted: \[1, 3, 5, 7, 9\]/.test(await pg.$eval('.lc-out', (e) => e.textContent)))
  await pg.screenshot({ path: path.join(out, '9-playground.png') })

  // ---------- phones and dark mode ----------
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' })
  await phone.addCookies([{ name: 'aa_session', value: token, url: API }])
  const ph = await phone.newPage()
  ph.on('pageerror', (e) => errors.push(`JS(phone): ${e.message.split('\n')[0]}`))
  for (const [name, url] of [['home', '/learn/dsa-java'], ['topic', '/learn/dsa-java/binary-search?step=visual'], ['problem', '/learn/dsa-java/binary-search/bs-find']]) {
    await ph.goto(`${API}${url}`, { waitUntil: 'networkidle' })
    await sleep(800)
    check(`phone: the ${name} page has no sideways scroll`, await noSideways(ph))
    await ph.screenshot({ path: path.join(out, `10-phone-${name}.png`), fullPage: true })
  }
  await phone.close()

  check('no page errors', errors.length === 0, errors.slice(0, 4).join(' / '))
} catch (e) {
  results.push(`ERROR ${e.message.split('\n').slice(0, 3).join(' | ')}`)
} finally {
  await browser?.close()
  srv.kill()
  console.log(results.join('\n'))
  if (/Error/.test(serverLog)) console.log('--- server errors ---\n' + serverLog.split('\n').filter((l) => /Error/.test(l)).slice(-8).join('\n'))
  process.exit(0)
}
