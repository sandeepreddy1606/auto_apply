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
const { seedCourses } = await import('./lib/learn/catalog.ts'); const { SOURCE_COURSES } = await import('./lib/learn/source.ts');
await seedCourses(SOURCE_COURSES);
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
  await pg.waitForSelector('.cx-card.java')
  const card = await pg.$eval('.cx-card.java', (e) => e.textContent)
  check('the Courses page shows the DSA with Java card', /Data Structures and Algorithms with Java/.test(card) && /133 topics/.test(card))
  check('no course card shows its stages', !(await pg.$('.cc-route')))
  await pg.screenshot({ path: path.join(out, '1-courses.png'), fullPage: true })

  // ---------- the course home ----------
  await pg.click('.cx-card.java h3 button')
  await pg.waitForURL(/\/learn\/dsa-java$/)
  // The heading shows "…" until your progress has loaded.
  await pg.waitForFunction(() => !/^…$/.test(document.querySelector('.cz-hero h2')?.textContent ?? '…'), null, { timeout: 15000 }).catch(() => {})
  check('a new learner is told to start with the first topic', /How this course works/.test(await pg.$eval('.cz-hero', (e) => e.textContent)))
  const modules = await pg.$$eval('.cz-mod', (els) => els.length)
  check('the curriculum lists every module, in parts', modules >= 25 && (await pg.$$('.cz-part')).length === 5, String(modules))
  check('every topic is written, none marked planned', !(await pg.$('.cz-topic.planned')))
  await pg.screenshot({ path: path.join(out, '2-home.png'), fullPage: true })

  // ---------- a topic, stage by stage ----------
  await pg.goto(`${API}/learn/dsa-java/binary-search`, { waitUntil: 'load' })
  // A topic not begun opens on its start screen: goals, the five steps, one way in.
  await pg.waitForSelector('.ti-main')
  check('Start screen: goals, five steps with minutes, the way in', (await pg.$$('.ti-goals li')).length >= 1 && (await pg.$$('.ti-steps li')).length === 5 && /Start with Read/.test(await pg.$eval('.ti-cta', (e) => e.textContent)))
  await pg.click('.ti-cta')
  await pg.waitForSelector('.tw-article')
  check('Read: the article, on this page, key terms and goals', (await pg.$$('.tw-toc li')).length >= 5 && (await pg.$$('.tw-terms > div')).length >= 3 && (await pg.$$('.tw-goals li')).length >= 5)
  check('Read: the halving figure shows each check', (await pg.$$('.lc-halving-row')).length >= 2)
  await pg.screenshot({ path: path.join(out, '3-topic.png') })
  await pg.click('#read-java .lc-java >> nth=0 >> button:has-text("Run")')
  await pg.waitForSelector('#read-java .lc-out', { timeout: 60000 })
  const outText = await pg.$eval('#read-java .lc-out', (e) => e.textContent)
  check('a lesson’s Java runs in the browser and prints the right output', /7\s*0\s*11\s*-1/.test(outText.replace(/\s+/g, ' ')) || outText.includes('7\n0\n11\n-1'), outText.slice(0, 120))
  await pg.click('#read-check .lc-quiz >> nth=0 >> .lc-opt >> nth=2')
  await pg.waitForSelector('#read-check .lc-quiz.wrong')
  check('a quick check is graded the moment you pick, and a wrong answer explains why', /mid = 4/.test(await pg.$eval('#read-check .lc-quiz.wrong', (e) => e.textContent)))
  await pg.click('.tw-foot-next') // Next: Watch it run
  await pg.waitForSelector('.tw-watch')

  // Watch it run: step, predict, see the running line.
  const say1 = await pg.$eval('.tw-watch-text', (e) => e.textContent)
  await pg.click('.tw-ctl[aria-label="Next step"]')
  check('the animation stops for a prediction', Boolean(await pg.$('.tw-predict-opts button:not([disabled])')) && await pg.$eval('.tw-ctl[aria-label="Next step"]', (e) => e.disabled))
  await pg.click('.tw-predict-opts button >> nth=1')
  check('the prediction is marked right, with the reason', /Right\./.test(await pg.$eval('.tw-predict', (e) => e.textContent)))
  await pg.click('.tw-ctl[aria-label="Next step"]')
  const say3 = await pg.$eval('.tw-watch-text', (e) => e.textContent)
  await pg.waitForSelector('.tw-code .cm-run-line', { timeout: 15000 })
  check('the animation steps, explains, and highlights the running Java line', say1 !== say3 && /lo = 6/.test(say3), say3)
  check('the variables show what changed', /lo/.test(await pg.$eval('.tw-vars', (e) => e.textContent)) && Boolean(await pg.$('.tw-vars dd.changed')))
  await pg.click('.tw-acc summary:has-text("dry run")')
  await pg.fill('.tw-acc .lc-quiz-out input', '3')
  await pg.click('.tw-acc .lc-quiz button:has-text("Check")')
  await pg.waitForSelector('.tw-acc .lc-quiz.right')
  check('the dry run’s check is graded (right answer)', true)
  await pg.click('.tw-own button')
  await pg.fill('.tw-own-form input[aria-label="The array, comma separated"]', '1, 5, 9, 13, 17, 21, 25')
  await pg.fill('.tw-own-form input[aria-label="Target"]', '21')
  await pg.click('.tw-own-form button[type=submit]')
  for (let k = 0; k < 40; k++) {
    if (/found it at index 5/.test(await pg.$eval('.tw-say', (e) => e.textContent))) break
    const ask = await pg.$('.tw-predict-opts button:not([disabled])')
    if (ask) { await ask.click(); continue }
    await pg.click('.tw-ctl[aria-label="Next step"]')
  }
  check('your own input plays to the end', /found it at index 5/.test(await pg.$eval('.tw-say', (e) => e.textContent)))
  await pg.screenshot({ path: path.join(out, '4-viz.png') })
  await pg.click('.tw-foot-next') // Next: Write it
  await pg.waitForSelector('.tw-code-stage .tw-ed .cm-content')

  // Write it: a wrong answer is caught on the samples; a right one is checked on every test and counts.
  const find = binarySearch.problems[0]
  check('Next is locked until the samples pass', await pg.$eval('.tw-foot-next', (e) => e.disabled))
  await setCode(pg, '.tw-ed', find.approaches[1].code.replace('return -1;\n    }\n}', 'return 0;\n    }\n}'))
  await pg.click('.tw-ed-run')
  await pg.waitForSelector('.tw-results-head', { timeout: 90000 })
  const wrong = await pg.$eval('.tw-results', (e) => e.textContent)
  check('a wrong solution is caught, with the failing test shown', /failed/.test(wrong) && /expected/.test(wrong), wrong.slice(0, 100))
  await setCode(pg, '.tw-ed', find.approaches[1].code)
  await pg.click('.tw-ed-run')
  await pg.waitForSelector('.tw-full.ok', { timeout: 90000 })
  check('a right solution passes the samples, then every test', /All \d+ tests pass/.test(await pg.$eval('.tw-full', (e) => e.textContent)))
  await pg.screenshot({ path: path.join(out, '5-write.png') })
  await pg.click('.tw-foot-next') // Next: Test it
  await pg.waitForSelector('.tw-plist')
  check('Test it lists every problem', (await pg.$$('.tw-plist li')).length === binarySearch.problems.length)

  // ---------- a problem ----------
  await pg.click('.tw-plist li >> nth=0 >> button')
  await pg.waitForSelector('.tw-test .tw-ed .cm-content')
  await setCode(pg, '.tw-ed', find.approaches[1].code.replace('i < nums.length', 'i <= nums.length').replace('int lo = 0, hi = nums.length - 1;', 'int lo = 0, hi = nums.length;'))
  await pg.click('.tw-ed-submit')
  await pg.waitForFunction(() => /Runtime error|Wrong answer/.test(document.querySelector('.tw-results')?.textContent ?? ''), null, { timeout: 90000 })
  const rt = await pg.$eval('.tw-results', (e) => e.textContent)
  check('an out-of-bounds bug is named, in Java terms, with the line and advice', /ArrayIndexOutOfBounds/.test(rt) && /one past|index went past/.test(rt), rt.slice(0, 160))
  await pg.screenshot({ path: path.join(out, '6-problem-error.png') })
  await setCode(pg, '.tw-ed', find.approaches[1].code)
  await pg.click('.tw-ed-submit')
  await pg.waitForSelector('.tw-accepted', { timeout: 90000 })
  check('a correct solution is accepted on every test', /all 10 tests passed/.test(await pg.$eval('.tw-accepted', (e) => e.textContent)))
  await pg.screenshot({ path: path.join(out, '7-accepted.png') })
  await pg.click('.tw-hint-next')
  check('hints open one at a time', (await pg.$$('.tw-hint')).length === 1)

  // The other two problems the assessment needs, opened by their own address.
  for (const id of ['bs-insert', 'bs-range']) {
    const p = binarySearch.problems.find((x) => x.id === id)
    await pg.goto(`${API}/learn/dsa-java/binary-search/${id}`, { waitUntil: 'load' })
    await pg.waitForSelector('.tw-test .tw-ed .cm-content')
    await setCode(pg, '.tw-ed', p.approaches.at(-1).code)
    await pg.click('.tw-ed-submit')
    await pg.waitForSelector('.tw-accepted', { timeout: 90000 })
  }
  check('three problems solved through the page', (await api('/api/learn/dsa-java')).stats.solved === 3)

  // ---------- the quiz and mastery ----------
  await pg.goto(`${API}/learn/dsa-java/binary-search?step=quiz`, { waitUntil: 'load' })
  await pg.waitForSelector('.tw-qcard')
  const before = await api('/api/learn/dsa-java')
  check('not mastered before the quiz (reading and solving aren’t enough)', !before.topics['binary-search'].mastered)
  for (const q of binarySearch.assessment.quiz) {
    await pg.waitForSelector('.tw-qcard h2')
    if (q.kind === 'choice') await pg.click(`.tw-qopts button >> nth=${q.answer}`)
    else if (q.kind === 'multi') { for (const a of q.answers) await pg.click(`.tw-qopts button >> nth=${a}`); await pg.click('.tw-qcheck') }
    else if (q.kind === 'output') { await pg.fill('.tw-qout input', q.answer); await pg.click('.tw-qcheck') }
    await pg.waitForSelector('.tw-qwhy.ok')
    await pg.click('.tw-foot-next')
  }
  await pg.waitForSelector('.td-head h1', { timeout: 30000 })
  check('the quiz is graded on the server, and the topic is done', /done/.test(await pg.$eval('.td-head h1', (e) => e.textContent)))
  await pg.screenshot({ path: path.join(out, '7b-done.png') })
  const after = await api('/api/learn/dsa-java')
  check('mastered once every piece of evidence is in', after.topics['binary-search'].mastered && after.stats.mastered === 1, JSON.stringify(after.topics['binary-search'].missing))
  check('the first review is scheduled', Boolean(after.rows['binary-search'].nextReviewAt))
  await pg.goto(`${API}/learn/dsa-java`, { waitUntil: 'networkidle' })
  await pg.waitForSelector('.cz-spots')
  const home = await pg.$eval('.cz', (e) => e.textContent)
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
