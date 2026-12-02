/**
 * End-to-end check of the interview journey with the scripted AI
 * (AUTO_APPLY_FAKE_AI=1: no real AI calls), on a COPY of a data dir:
 *
 *   dashboard (popular rounds, history: import, filters, pages) → View all →
 *   AI Interview setup (resume upload checks) → readiness (required checks,
 *   full screen) → the interview (streamed turns, stages) → full screen left →
 *   leave and rejoin → another tab takes over → time runs out → the debrief
 *   (written by the worker) → the report → back in the history.
 *
 *   npm run build
 *   node scripts/interview-e2e.mjs <out-dir> <data-dir-to-copy>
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
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'aa-iv-e2e-'))
for (const f of fs.readdirSync(source)) if (!['browser-profile', 'logs', 'browser-profile-chrome'].includes(f)) fs.cpSync(path.join(source, f), path.join(data, f), { recursive: true })
const env = { ...process.env, AUTO_APPLY_DATA_DIR: data, AUTO_APPLY_NO_BACKGROUND: '1', AUTO_APPLY_FAKE_AI: '1' }
delete env.AUTO_APPLY_NO_WORKER
delete env.DATABASE_URL
const TS = ['--experimental-strip-types', '--no-warnings', '--import', './scripts/ts-resolve.mjs']
const node = (code) => spawnSync(process.execPath, [...TS, '--input-type=module', '-e', code], { cwd: ROOT, env, encoding: 'utf-8' })

// Sign in, and put 23 interviews in the OLD storage to check the import and paging.
const seed = node(`
const a = await import('./lib/server/auth.ts'); const { sql } = await import('./lib/server/db.ts');
const { runAs } = await import('./lib/server/tenant.ts'); const { kvSet } = await import('./lib/tasks/queue.ts');
const iv = await import('./lib/interviews/index.ts');
const u = await sql.one('SELECT id FROM users ORDER BY id LIMIT 1');
const s = await a.createSession(Number(u.id), true, { userAgent: 'iv-e2e' }); console.log('TOKEN=' + s.token); console.log('UID=' + u.id);
await runAs(Number(u.id), async () => {
  await sql.run('DELETE FROM interview_sessions WHERE user_id = ?', [Number(u.id)]);
  await kvSet('interviews.imported_v1', null);
  const old = Array.from({ length: 23 }, (_, i) => {
    const kind = i % 4 === 0 ? 'hr' : 'coding';
    const at = new Date(Date.now() - (i + 1) * 86400000).toISOString();
    const x = iv.newSession({ kind, topic: kind === 'hr' ? 'Tell me about yourself' : 'Sliding window', level: 'mid', minutes: 30, role: '', mode: 'video', style: 'balanced', useResume: false, resume: 'none', jobId: null, focus: '' }, 'old-' + i, at);
    delete x.status; delete x.createdAt;
    return { ...x, done: true, endedAt: at, messages: [{ role: 'interviewer', text: 'Q', at }, { role: 'candidate', text: 'A', at }] };
  });
  await kvSet('interviews.sessions', old);
});
process.exit(0)`)
const token = /TOKEN=(\S+)/.exec(seed.stdout)?.[1]
const uid = /UID=(\S+)/.exec(seed.stdout)?.[1]
if (!token) throw new Error(seed.stderr.slice(-800))

const PORT = 9400 + Math.floor(Math.random() * 50)
const API = `http://127.0.0.1:${PORT}`
const srv = spawn(process.execPath, [path.join(ROOT, 'node_modules/next/dist/bin/next'), 'start', '-p', String(PORT), '-H', '127.0.0.1'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] })
let serverLog = ''
srv.stdout.on('data', (d) => (serverLog += d))
srv.stderr.on('data', (d) => (serverLog += d))
fs.mkdirSync(path.join(data, 'logs'), { recursive: true })
const wlog = fs.openSync(path.join(data, 'logs', 'worker.log'), 'a')
const worker = spawn(process.execPath, [...TS, path.join(ROOT, 'worker', 'index.ts')], { cwd: ROOT, env, stdio: ['ignore', wlog, wlog] })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
for (let i = 0; i < 160; i++) {
  try { if ((await fetch(`${API}/api/health`)).ok) break } catch {}
  await sleep(500)
}

const results = []
const check = (name, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? `: ${extra}` : ''}`)
const resumeTxt = path.join(data, 'my-resume.txt')
fs.writeFileSync(resumeTxt, 'Asha Rao\nSoftware Engineer at Demo Labs (2022 to present)\n- Built a payments reconciliation service in Go handling 2 million events a day\n- Cut p99 latency from 900 ms to 120 ms by moving hot reads to Redis\nProjects: TrackIt, a habit tracker in React Native\nSkills: Go, Python, PostgreSQL, Redis, Kubernetes, AWS\n')
const badFile = path.join(data, 'photo.png')
fs.writeFileSync(badFile, Buffer.alloc(100, 1))
const bigFile = path.join(data, 'huge.pdf')
fs.writeFileSync(bigFile, Buffer.alloc(6 * 1024 * 1024, 1))

let browser
try {
  browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] })
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, colorScheme: 'dark', permissions: ['camera', 'microphone'] })
  await ctx.addCookies([{ name: 'aa_session', value: token, url: API }])
  const pg = await ctx.newPage()
  const errors = []
  pg.on('pageerror', (e) => errors.push(`JS: ${e.message.split('\n')[0]}`))
  pg.on('dialog', (d) => d.accept())

  // ---------- dashboard ----------
  await pg.goto(`${API}/interviews`, { waitUntil: 'networkidle' })
  await pg.waitForSelector('.iv-hrow')
  check('header: 1:1 Interview and AI Interview', Boolean(await pg.$('.iv-head-actions .btn:has-text("1:1 Interview")')) && Boolean(await pg.$('.iv-head-actions .btn.primary:has-text("AI Interview")')))
  await pg.click('.iv-head-actions .btn:has-text("1:1 Interview")')
  await pg.waitForSelector('.iv-1on1')
  await pg.click('.iv-1on1 .btn.primary:has-text("Tell me when")')
  await pg.waitForFunction(() => /On the list/.test(document.querySelector('.iv-head-actions')?.textContent ?? ''))
  check('1:1 Interview: join the waitlist, and the button shows it', true)
  const popular = await pg.$$eval('.iv-kinds.three .iv-kind b', (els) => els.map((e) => e.textContent))
  check('three popular rounds in one row', popular.join(',') === 'Coding,Behavioral,Resume deep-dive', popular.join(','))
  const total = await pg.$eval('.iv-history .sec-count', (e) => e.textContent)
  check('history imported all 23 old interviews (not capped at 30 or 10)', /^23 /.test(total), total)
  check('10 rows per page', (await pg.$$('.iv-hrow')).length === 10)
  await pg.screenshot({ path: path.join(out, '1-dashboard.png'), fullPage: true })
  await pg.click('.ivp-nav .btn:has-text("3")')
  await pg.waitForFunction(() => document.querySelectorAll('.iv-hrow').length === 3)
  check('page 3 shows the last 3, and the address keeps it', pg.url().includes('page=3'))
  await pg.selectOption('.iv-filters select[aria-label="Round"]', 'hr')
  await pg.waitForFunction(() => /^6 interviews match/.test(document.querySelector('.iv-history .sec-count')?.textContent ?? ''))
  check('round filter runs on the server (6 HR of 23)', pg.url().includes('kind=hr') && !pg.url().includes('page=3'))
  await pg.fill('.ivh-search input', 'nothing-like-this')
  await pg.waitForSelector('.iv-list-msg')
  check('no-results state with a way out', Boolean(await pg.$('.iv-list-msg .link-btn')))
  await pg.click('.iv-list-msg .link-btn')
  await pg.waitForFunction(() => /^23 /.test(document.querySelector('.iv-history .sec-count')?.textContent ?? ''))
  check('clear filters restores the list', true)

  // ---------- view all ----------
  await pg.click('.iv-popular .sec-link')
  await pg.waitForSelector('.iv-types')
  check('View all lists every round', (await pg.$$('.iv-types > li')).length === 6)
  await pg.screenshot({ path: path.join(out, '2-types.png'), fullPage: true })

  // ---------- setup ----------
  await pg.goto(`${API}/interviews`, { waitUntil: 'networkidle' })
  await pg.click('.iv-head-actions .btn.primary')
  await pg.waitForSelector('.ivs-preview')
  await pg.waitForSelector('.ivs-resume select, .ivs-resume-none')
  const firstResume = await pg.$eval('.ivs-resume select', (e) => e.selectedOptions[0]?.textContent ?? '').catch(() => '')
  check('setup opens with the resume from the profile', Boolean(firstResume), firstResume)
  const fits = await pg.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1)
  check('setup fits on one screen (1440×950)', fits, String(await pg.evaluate(() => document.documentElement.scrollHeight)))
  await pg.setInputFiles('.ivs-resume input[type=file]', badFile)
  await pg.waitForSelector('.ivs-resume .ivs-msg.bad')
  check('wrong file type is refused before upload', /PDF, a Word/.test(await pg.$eval('.ivs-resume .ivs-msg.bad', (e) => e.textContent)))
  await pg.setInputFiles('.ivs-resume input[type=file]', bigFile)
  await pg.waitForFunction(() => /5 MB/.test(document.querySelector('.ivs-resume .ivs-msg.bad')?.textContent ?? ''))
  check('a file over 5 MB is refused before upload', true)
  await pg.setInputFiles('.ivs-resume input[type=file]', resumeTxt)
  await pg.waitForSelector('.ivs-resume .ivs-msg.ok', { timeout: 15000 })
  await pg.waitForFunction(() => document.querySelector('.ivs-resume select')?.selectedOptions[0]?.textContent === 'my-resume.txt', null, { timeout: 10000 }).catch(() => {})
  const chosen = await pg.$eval('.ivs-resume select', (e) => e.selectedOptions[0]?.textContent ?? '')
  check('an uploaded resume is read, listed and selected', chosen === 'my-resume.txt', chosen)
  await pg.click('.ivs-round.coding')
  await pg.click('.ivs-seg button:has-text("15 min")')
  // Arrow keys move through a choice group like native radios.
  await pg.focus('.ivs-seg button.on:has-text("15 min")')
  await pg.keyboard.press('ArrowRight')
  const afterKey = await pg.$eval('[aria-labelledby="len"] button.on', (e) => e.textContent)
  check('arrow keys move through choices', afterKey === '20 min', afterKey)
  await pg.keyboard.press('ArrowLeft')
  const pv = await pg.$eval('.ivs-preview', (e) => e.textContent)
  check('the preview follows the choices', /15 min/.test(pv) && /my-resume\.txt/.test(pv) && /Coding/.test(pv))
  await pg.screenshot({ path: path.join(out, '3-setup.png') })
  await pg.click('.ivs-next')
  await pg.waitForURL(/\/interviews\/[0-9a-f-]{36}$/)
  const iid = pg.url().split('/').pop()
  const created = await (await fetch(`${API}/api/interviews/${iid}`, { headers: { Authorization: `Bearer ${token}` } })).json()
  check('the interview reads the uploaded resume', /payments reconciliation service in Go/.test(created.context ?? '') && created.resumeLabel === 'my-resume.txt' && created.status === 'ready')

  // ---------- readiness ----------
  await pg.waitForSelector('.ivc-list')
  await pg.waitForFunction(() => /is ready, with your first question/.test(document.body.textContent))
  const startDisabled = await pg.$eval('.ivs-next', (e) => e.disabled)
  check('Start stays disabled until full screen', startDisabled)
  const checks = await pg.$$eval('.ivc-row', (els) => els.map((e) => `${e.querySelector('.ivc-name b')?.textContent}=${e.className.replace('ivc-row ', '')}`))
  check('the microphone row shows the device in use and a live meter', /Using /.test(await pg.$eval('.ivc-row:has(.ivc-meter) .ivc-detail', (e) => e.textContent)))
  check('the check page uses the same frame as the setup', Boolean(await pg.$('.ivs-head .iv-steps li.on:has-text("Check")')) && Boolean(await pg.$('.ivs-preview .ivr-cam')))
  check('no headphones option', !(await pg.$('text=headphones')))
  const checkFits = await pg.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1)
  check('the check page fits on one screen (1440×950)', checkFits, String(await pg.evaluate(() => document.documentElement.scrollHeight)))
  await pg.screenshot({ path: path.join(out, '4-readiness.png'), fullPage: true })
  await pg.click('.ivc-row button:has-text("Enter full screen")')
  await pg.waitForFunction(() => Boolean(document.fullscreenElement), null, { timeout: 5000 })
  await pg.waitForFunction(() => !document.querySelector('.ivs-next')?.disabled, null, { timeout: 15000 }).catch(() => {})
  const enabled = await pg.$eval('.ivs-next', (e) => !e.disabled)
  check('all required checks pass once in full screen', enabled, checks.join(', '))

  // ---------- the interview ----------
  await pg.click('.ivs-next')
  await pg.waitForSelector('.vr-stages')
  await pg.waitForFunction(() => document.querySelector('.vr-stages li.on')?.textContent === 'The problem', null, { timeout: 20000 })
  check('the prepared opening plays at once; stage: the problem', true)
  const begun = await (await fetch(`${API}/api/interviews/${iid}`, { headers: { Authorization: `Bearer ${token}` } })).json()
  check('Start started the clock on the server', begun.status === 'live' && Boolean(begun.lease))
  // Speaking is the default; typing sits behind "Type instead".
  await pg.waitForSelector('.vr-type-link, .vr-type input', { timeout: 20000 })
  await pg.waitForSelector('.vr-self .vr-level', { timeout: 8000 }).catch(() => {})
  await sleep(300)
  // (When speech recognition fails, the box shows at once, as it should.)
  const speechFailed = Boolean(await pg.$('.vr-cap-err'))
  check('typing hides behind “Type instead” when speech works, and shows when it fails',
    speechFailed ? Boolean(await pg.$('.vr-type input')) : Boolean(await pg.$('.vr-type-link')) && !(await pg.$('.vr-type input')), speechFailed ? 'speech failed here: box shown' : 'speech works: link shown')
  check('the interviewer is a voice orb, not a cartoon', Boolean(await pg.$('.vr-orb')) && !(await pg.$('.vr-face')))
  const bar = await pg.$$eval('.vr-controls > button, .vr-controls > .vr-more > button', (els) => els.map((e) => e.textContent.trim()))
  check('a short call bar: Mute, Code, Hint, Pause, More, Done, End', ['Mute', 'Code', 'Hint', 'Pause', 'More', 'Done', 'End'].every((x) => bar.some((b) => b.startsWith(x))) && !bar.some((b) => /^(Repeat|Transcript|Camera)/.test(b)), bar.join(' | '))
  await pg.click('.vr-more > button')
  const menu = await pg.$$eval('.vr-menu button', (els) => els.map((e) => e.textContent))
  check('More holds Repeat, Transcript and Camera', menu.length === 3 && /Repeat/.test(menu[0]) && /transcript/.test(menu[1]) && /camera/.test(menu[2]), menu.join(' | '))
  await pg.keyboard.press('Escape')
  if (await pg.$('.vr-type-link')) await pg.click('.vr-type-link')
  await pg.waitForSelector('.vr-type input')
  await pg.fill('.vr-type input', 'I would use a sliding window with a hash map of counts.')
  await pg.press('.vr-type input', 'Enter')
  await pg.waitForFunction(() => document.querySelector('.vr-stages li.on')?.textContent === 'Approach', null, { timeout: 20000 })
  check('an answer gets the next turn', true)
  await pg.screenshot({ path: path.join(out, '5-room.png') })

  // Pause stops the clock; Resume carries on.
  await pg.waitForFunction(() => !document.querySelector('.vr-controls button[title*="Stop the clock"]')?.disabled, null, { timeout: 20000 })
  await pg.click('.vr-controls button:has-text("Pause")')
  await pg.waitForSelector('#pause-h')
  const clockPaused = await pg.$eval('.vr-clock', (e) => e.textContent)
  await sleep(2200)
  const clockStill = await pg.$eval('.vr-clock', (e) => e.textContent)
  check('Pause stops the clock', /paused/.test(clockPaused) && clockPaused === clockStill, `${clockPaused} → ${clockStill}`)
  await pg.screenshot({ path: path.join(out, '5b-paused.png') })
  await pg.click('.iv-guard .btn.primary:has-text("Resume")')
  await pg.waitForFunction(() => !document.querySelector('#pause-h'))
  const afterPause = await (await fetch(`${API}/api/interviews/${iid}`, { headers: { Authorization: `Bearer ${token}` } })).json()
  check('Resume carries on, and the pause is counted', !afterPause.pausedAt && afterPause.pauses === 1)

  // Leaving full screen pauses the interview.
  await pg.evaluate(() => document.exitFullscreen())
  await pg.waitForSelector('.iv-guard')
  check('leaving full screen shows the pause screen', true)
  await pg.screenshot({ path: path.join(out, '6-fullscreen-guard.png') })
  await pg.click('.iv-guard .btn')
  await pg.waitForFunction(() => Boolean(document.fullscreenElement) && !document.querySelector('.iv-guard'))
  await sleep(500)
  const exits = (await (await fetch(`${API}/api/interviews/${iid}`, { headers: { Authorization: `Bearer ${token}` } })).json()).integrity?.fullscreenExits
  check('the exit is noted for the report', exits === 1, String(exits))

  // Leave and rejoin.
  await pg.click('.vr-top .vr-btn.ghost')
  await pg.waitForSelector('.iv-resume')
  check('the dashboard offers to rejoin', /in progress/.test(await pg.$eval('.iv-resume b', (e) => e.textContent)))
  await pg.click('.iv-resume .btn')
  await pg.waitForSelector('.ivc-list')
  check('rejoining goes through the readiness check again', /Rejoin/.test(await pg.$eval('.ivs-next', (e) => e.textContent)))
  await pg.click('.ivc-row button:has-text("Enter full screen")')
  await pg.waitForFunction(() => !document.querySelector('.ivs-next')?.disabled, null, { timeout: 15000 })
  await pg.click('.ivs-next')
  await pg.waitForSelector('.vr-stages')

  // Another tab takes over; this one is told.
  const pg2 = await ctx.newPage()
  pg2.on('pageerror', (e) => errors.push(`JS(tab2): ${e.message.split('\n')[0]}`))
  await pg2.goto(`${API}/interviews/${iid}`, { waitUntil: 'load' })
  await pg2.waitForSelector('.ivc-list')
  await pg2.click('.ivc-row button:has-text("Enter full screen")')
  await pg2.waitForFunction(() => !document.querySelector('.ivs-next')?.disabled, null, { timeout: 15000 })
  await pg2.click('.ivs-next')
  await pg2.waitForSelector('.iv-notice')
  check('a second tab is told the interview is open elsewhere', /another tab/.test(await pg2.$eval('.iv-notice h2', (e) => e.textContent)))
  await pg2.screenshot({ path: path.join(out, '7-other-tab.png') })
  await pg2.click('.iv-notice .btn.primary')
  await pg2.waitForSelector('.vr-stages')
  await pg.waitForSelector('.iv-notice', { timeout: 30000 })
  check('the first tab stops once the second takes over', /another tab/.test(await pg.$eval('.iv-notice h2', (e) => e.textContent)))
  await pg.close()

  // Time runs out: move the clock back so 10 seconds are left, then answer.
  const shift = node(`
    const { sql } = await import('./lib/server/db.ts');
    const r = await sql.one('SELECT data FROM interview_sessions WHERE id = ?', ['${iid}']);
    const s = JSON.parse(r.data); s.startedAt = new Date(Date.now() - (15 * 60 - 10) * 1000).toISOString();
    await sql.run('UPDATE interview_sessions SET data = ?, started_at = ? WHERE id = ?', [JSON.stringify(s), s.startedAt, '${iid}']); process.exit(0)`)
  check('clock moved for the test', shift.status === 0, shift.stderr.slice(-200))
  await pg2.waitForSelector('.vr-type-link, .vr-type input', { timeout: 20000 })
  if (await pg2.$('.vr-type-link')) await pg2.click('.vr-type-link')
  await pg2.waitForSelector('.vr-type input')
  await pg2.fill('.vr-type input', 'And for an empty array I return zero.')
  await pg2.press('.vr-type input', 'Enter')
  await pg2.waitForSelector('.iv-notice', { timeout: 60000 })
  const ended = await pg2.$eval('.iv-notice h2', (e) => e.textContent)
  check('time runs out: the interviewer closes and the room ends by itself', ended === 'Time’s up', ended)
  const after = await (await fetch(`${API}/api/interviews/${iid}`, { headers: { Authorization: `Bearer ${token}` } })).json()
  check('the server recorded why it ended', after.status === 'ended' && after.endReason === 'time_up' && after.messages.at(-1).stage === 'wrap', `${after.status}/${after.endReason}`)
  check('full screen is released after the interview', await pg2.evaluate(() => !document.fullscreenElement))
  await pg2.screenshot({ path: path.join(out, '8-ended.png'), fullPage: true })

  // Debrief, written by the worker.
  await pg2.click('.iv-notice .btn.primary')
  await pg2.waitForSelector('.iv-scoring, .report', { timeout: 15000 })
  await pg2.screenshot({ path: path.join(out, '9-scoring.png') })
  await pg2.waitForSelector('.report', { timeout: 60000 })
  check('the debrief is written in the background and the report appears', true)
  await pg2.screenshot({ path: path.join(out, '10-report.png'), fullPage: true })

  await pg2.goto(`${API}/interviews?status=completed`, { waitUntil: 'networkidle' })
  await pg2.waitForSelector('.iv-hrow')
  const row = await pg2.$eval('.iv-hrow', (e) => e.textContent)
  check('history shows it completed, scored, with its report', /Completed/.test(row) && /View report/.test(row) && /\/4/.test(row), row.slice(0, 120))

  // Phone layouts.
  await pg2.setViewportSize({ width: 390, height: 844 })
  await pg2.goto(`${API}/interviews`, { waitUntil: 'networkidle' })
  await pg2.screenshot({ path: path.join(out, '11-phone-dashboard.png'), fullPage: true })
  const overflow = await pg2.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  check('no sideways scroll on a phone', overflow <= 1, String(overflow))
  await pg2.goto(`${API}/interviews/new`, { waitUntil: 'networkidle' })
  await pg2.waitForSelector('.ivs-preview')
  await pg2.screenshot({ path: path.join(out, '12-phone-setup.png'), fullPage: true })

  check('no page errors', errors.length === 0, errors.slice(0, 4).join(' / '))
} catch (e) {
  results.push(`ERROR ${e.message.split('\n')[0]}`)
} finally {
  await browser?.close()
  srv.kill()
  worker.kill()
  console.log(results.join('\n'))
  const wl = path.join(data, 'logs', 'worker.log')
  if (fs.existsSync(wl)) console.log('--- worker log tail ---\n' + fs.readFileSync(wl, 'utf8').split('\n').filter((l) => /interview|✗|error/i.test(l)).slice(-8).join('\n'))
  if (/Error/.test(serverLog)) console.log('--- server errors ---\n' + serverLog.split('\n').filter((l) => /Error/.test(l)).slice(-8).join('\n'))
  process.exit(0)
}
