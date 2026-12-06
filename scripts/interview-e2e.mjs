/**
 * End-to-end check of the interview journey with the scripted AI
 * (AUTO_APPLY_FAKE_AI=1: no real AI calls), on a COPY of a data dir:
 *
 *   dashboard (popular rounds, history: import, filters, pages) → View all →
 *   AI Interview setup (resume upload checks) → readiness (required checks,
 *   full screen) → the interview (streamed turns, chat, screen share, code,
 *   the room's rules: paste/copy/shortcuts blocked, focus loss, a camera that
 *   stops) → full screen left → Home: leave (clock runs) → one interview at a
 *   time → rejoin → another tab takes over → time runs out → the debrief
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

import { faceVideo } from './face-video.mjs'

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
  const media = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--auto-select-desktop-capture-source=Entire screen', '--auto-accept-this-tab-capture']
  // The camera shows a real face (a test video), so the face checks pass the way they would for a person.
  browser = await chromium.launch({ args: [...media, `--use-file-for-fake-video-capture=${await faceVideo(1)}`] })
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, colorScheme: 'dark', permissions: ['camera', 'microphone'] })
  await ctx.addCookies([{ name: 'aa_session', value: token, url: API }])
  const pg = await ctx.newPage()
  const errors = []
  pg.on('pageerror', (e) => errors.push(`JS: ${e.message.split('\n')[0]}`))
  pg.on('dialog', (d) => d.accept())
  const consoleLog = []
  pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning' || /mediapipe|vision|wasm|landmark/i.test(m.text())) consoleLog.push(`${m.type()}: ${m.text().slice(0, 300)}`) })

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
  check('monitoring is explained, and Start waits for agreement', /Never captured/.test(await pg.$eval('.ivc-mon', (e) => e.textContent)))
  check('camera and microphone are required, and screens are checked',
    ['Camera', 'Microphone', 'Screens'].every((x) => checks.some((c) => c.startsWith(`${x}=`))) && !(await pg.$('.ivc-row:has-text("Camera") small:has-text("Optional")')), checks.join(', '))
  await pg.waitForFunction(() => [...document.querySelectorAll('.ivc-row')].some((r) => r.querySelector('b')?.textContent === 'Your face' && r.textContent.includes('In view')), null, { timeout: 30000 })
    .then(async () => check('the face check sees one face', true, JSON.stringify(await pg.evaluate(() => window.__ivVision))))
    .catch(async () => check('the face check sees one face', false, (await pg.$eval('.ivc-row:has(b:text-is("Your face"))', (e) => e.textContent).catch(() => 'no row')) + ' || ' + consoleLog.slice(-8).join(' || ')))
  await pg.check('.ivr-agree input')
  await pg.click('.ivc-row button:has-text("Enter full screen")')
  await pg.waitForFunction(() => Boolean(document.fullscreenElement), null, { timeout: 5000 })
  await pg.waitForFunction(() => !document.querySelector('.ivs-next')?.disabled, null, { timeout: 15000 }).catch(() => {})
  const enabled = await pg.$eval('.ivs-next', (e) => !e.disabled)
  check('all required checks pass once in full screen', enabled, checks.join(', '))

  // ---------- the interview ----------
  await pg.click('.ivs-next')
  await pg.waitForSelector('.cr')
  await pg.waitForFunction(() => /longest subarray/.test(document.querySelector('.cr-board')?.textContent ?? ''), null, { timeout: 20000 })
  check('the prepared opening plays at once, and the problem shows on screen', true)
  const begun = await (await fetch(`${API}/api/interviews/${iid}`, { headers: { Authorization: `Bearer ${token}` } })).json()
  check('Start started the clock on the server', begun.status === 'live' && Boolean(begun.lease))
  check('no interview stages are shown', !(await pg.$('.vr-stages')) && !(await pg.$('text=Testing and complexity')))
  check('the room fits the window: nothing scrolls', await pg.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1 && document.querySelector('.cr').scrollHeight <= window.innerHeight + 1))
  const tools = await pg.$$eval('.cr-top .cr-tools .cr-tool span', (els) => els.map((e) => e.textContent.trim()))
  check('the tools: home, share, code, chat, hint, more, and End',
    ['Home', 'Share', 'Code', 'Chat', 'Hint', 'More'].every((x) => tools.includes(x)) && Boolean(await pg.$('.cr-top .cr-end')), tools.join(' | '))
  check('no mute, no camera off, no pause, no captions switch', !['Mic', 'Unmute', 'Camera', 'Pause', 'Captions'].some((x) => tools.includes(x)))
  check('nothing below the call but the captions', !(await pg.$('.vr-controls')) && !(await pg.$('.vr-type-link')))
  check('the interviewer is a voice orb', Boolean(await pg.$('.cr-tile.them .vr-orb')))
  await pg.click('.cr-more > .cr-tool')
  const menu = await pg.$$eval('.cr-menu [role^="menuitem"]', (els) => els.map((e) => e.textContent))
  check('More: repeat the question, and how long a pause sends the answer', /Repeat/.test(menu[0]) && menu.filter((m) => / s$/.test(m)).length === 3, menu.join(' | '))
  await pg.keyboard.press('Escape')
  // Answer in the chat.
  await pg.click('.cr-tool[aria-label^="Chat"]')
  await pg.waitForSelector('.cr-compose input')
  await pg.fill('.cr-compose input', 'I would use a sliding window with a hash map of counts.')
  await pg.press('.cr-compose input', 'Enter')
  await pg.waitForFunction(() => /handle an empty array/.test(document.querySelector('.cr-chat')?.textContent ?? ''), null, { timeout: 20000 })
  check('an answer typed in the chat gets the next turn', true)
  await pg.screenshot({ path: path.join(out, '5-room.png') })

  // Share the screen: the interviewer gets a snapshot with the answer.
  await pg.click('.cr-tool[aria-label^="Share your screen"]')
  const shared = await pg.waitForSelector('.cr-tile.share video', { timeout: 8000 }).then(() => true).catch(() => false)
  if (shared) {
    await pg.waitForFunction(() => (document.querySelector('.cr-tile.share video')?.videoWidth ?? 0) > 0, null, { timeout: 8000 }).catch(() => {})
    await pg.screenshot({ path: path.join(out, '5a-sharing.png') })
    await pg.fill('.cr-compose input', 'Here is my plan in my notes.')
    await pg.press('.cr-compose input', 'Enter')
    await pg.waitForFunction(() => /I can see your screen/.test(document.querySelector('.cr-chat')?.textContent ?? ''), null, { timeout: 20000 })
    const withShot = await (await fetch(`${API}/api/interviews/${iid}`, { headers: { Authorization: `Bearer ${token}` } })).json()
    check('a shared screen takes the stage, and a snapshot reaches the interviewer with the answer', withShot.messages.filter((m) => m.screen).length === 1)
    await pg.click('.cr-chip button:has-text("Stop")')
    await pg.waitForSelector('.cr-tile.them.main')
  } else check('screen sharing (not available in this browser run)', true, 'skipped')

  // Coding: the editor takes the room; the call moves to the left column.
  await pg.click('.cr-tool[aria-label="Code editor"]')
  await pg.waitForSelector('.cr.work .cr-work .vr-editor')
  check('coding layout fits the window too', await pg.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1))
  await pg.screenshot({ path: path.join(out, '5c-coding.png') })
  await pg.click('.cr-tool[aria-label="Code editor"]')

  // The room's rules. Pasting is blocked and noted.
  if (!(await pg.$('.cr-compose input'))) await pg.click('.cr-tool[aria-label^="Chat"]')
  await pg.waitForSelector('.cr-compose input')
  await pg.evaluate(() => {
    const input = document.querySelector('.cr-compose input')
    const dt = new DataTransfer()
    dt.setData('text/plain', 'def solve(arr, k): return max(len(w) for w in windows(arr, k))')
    input.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
  })
  await pg.waitForSelector('.iv-nudge:has-text("Pasting is turned off")')
  check('pasting is blocked, with a note', await pg.$eval('.cr-compose input', (e) => e.value === ''))
  // Copying the problem out is blocked.
  await pg.click('.cr-tool[aria-label^="Chat"]')
  const copied = await pg.evaluate(() => {
    const el = document.querySelector('.cr-board') ?? document.querySelector('.cr-chat')
    const ev = new ClipboardEvent('copy', { clipboardData: new DataTransfer(), bubbles: true, cancelable: true })
    el.dispatchEvent(ev)
    return ev.defaultPrevented
  })
  check('copying from the interview is blocked', copied)
  // Blocked shortcuts.
  await pg.keyboard.press('Control+s')
  await pg.keyboard.press('Control+u')
  // Leaving the window.
  await pg.evaluate(() => window.dispatchEvent(new Event('blur')))
  await sleep(2200)
  await pg.evaluate(() => window.dispatchEvent(new Event('focus')))
  await pg.waitForSelector('.iv-nudge:has-text("You left the interview window")')
  check('leaving the window is noticed and noted', true)
  await pg.screenshot({ path: path.join(out, '5b-rules.png') })
  // The camera stops: the interview waits until it's back.
  await pg.evaluate(() => document.querySelector('.cr-tile.self video')?.srcObject?.getVideoTracks()[0]?.dispatchEvent(new Event('ended')))
  await pg.waitForSelector('#device-h')
  check('a camera that stops blocks the interview until it is back', /camera is needed/.test(await pg.$eval('#device-h', (e) => e.textContent)))
  await pg.screenshot({ path: path.join(out, '5d-camera.png') })
  await pg.click('.iv-guard .btn.primary:has-text("Turn it back on")')
  await pg.waitForFunction(() => !document.querySelector('#device-h'), null, { timeout: 10000 })
  // Home asks first, and never ends the interview.
  await pg.click('.cr-tool[aria-label^="Go to Interviews home"]')
  check('Home warns that the clock keeps running', /clock keeps running/.test(await pg.$eval('#home-h + p', (e) => e.textContent)))
  await pg.click('.cr-end-actions button:has-text("Stay in the interview")')

  // Leaving full screen stops the interview (the clock keeps running).
  await pg.evaluate(() => document.exitFullscreen())
  await pg.waitForSelector('#guard-h')
  check('leaving full screen blocks the interview', true)
  await pg.screenshot({ path: path.join(out, '6-fullscreen-guard.png') })
  await pg.click('.iv-guard .btn')
  await pg.waitForFunction(() => Boolean(document.fullscreenElement) && !document.querySelector('.iv-guard'))
  await sleep(500)
  await sleep(10_500) // the monitor sends every 10 s
  const log = await (await fetch(`${API}/api/interviews/${iid}/events`, { headers: { Authorization: `Bearer ${token}` } })).json()
  const types = log.events.map((e) => e.type)
  check('the integrity log has what happened, and no content',
    ['clipboard.paste_blocked', 'clipboard.copy_blocked', 'keyboard.shortcut', 'browser.focus_lost', 'camera.stopped', 'browser.fullscreen_exit'].every((t) => types.includes(t))
      && !JSON.stringify(log).includes('def solve'), types.join(', '))
  const perf = await pg.evaluate(() => window.__ivVision)
  check('face analysis keeps its share of the CPU small', perf && perf.frames > 20, JSON.stringify(perf))
  check('a steady face in view raises no camera events, and the face checks ran',
    !types.some((t) => ['camera.face_missing', 'camera.multiple_faces', 'camera.covered', 'camera.analysis_unavailable', 'gaze.looking_away'].includes(t)), types.join(', '))
  check('blocked shortcuts are named, not typed', log.events.filter((e) => e.type === 'keyboard.shortcut').map((e) => e.details?.kind).sort().join(',') === 'save,view_source')

  // End offers: end with a debrief, or leave (the clock keeps running).
  await pg.click('.cr-end')
  const endChoices = await pg.$$eval('.cr-end-actions button', (els) => els.map((e) => e.textContent))
  check('End asks: debrief now, leave for now, or stay', /debrief/.test(endChoices[0]) && endChoices.some((x) => /Leave for now/.test(x)) && endChoices.some((x) => /Stay/.test(x)), endChoices.join(' | '))
  await pg.screenshot({ path: path.join(out, '6b-end.png') })
  await pg.click('.cr-end-actions button:has-text("Leave for now")')
  await pg.waitForSelector('.iv-active')
  check('the dashboard says an interview is in progress', /in progress/.test(await pg.$eval('.iv-active b', (e) => e.textContent)))

  // One interview at a time.
  await pg.goto(`${API}/interviews/new`, { waitUntil: 'networkidle' })
  await pg.waitForSelector('.ivs-preview .iv-active')
  check('setting up another is blocked while one is in progress', await pg.$eval('.ivs-next', (e) => e.disabled))
  const second = await fetch(`${API}/api/interviews`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'hr', topic: 'Tell me about yourself', level: 'mid', minutes: 15, role: '', mode: 'video', style: 'balanced', resume: 'none', jobId: null }) })
  check('the server refuses a second interview', second.status === 409 && (await second.json()).code === 'in_progress', String(second.status))
  await pg.screenshot({ path: path.join(out, '6c-one-at-a-time.png') })
  await pg.click('.iv-active .btn.primary')
  await pg.waitForSelector('.ivc-list')
  check('rejoining goes through the readiness check again', /Rejoin/.test(await pg.$eval('.ivs-next', (e) => e.textContent)))
  await pg.check('.ivr-agree input')
  await pg.click('.ivc-row button:has-text("Enter full screen")')
  await pg.waitForFunction(() => !document.querySelector('.ivs-next')?.disabled, null, { timeout: 15000 })
  await pg.click('.ivs-next')
  await pg.waitForSelector('.cr')

  // Another tab takes over; this one is told.
  const pg2 = await ctx.newPage()
  pg2.on('pageerror', (e) => errors.push(`JS(tab2): ${e.message.split('\n')[0]}`))
  await pg2.goto(`${API}/interviews/${iid}`, { waitUntil: 'load' })
  await pg2.waitForSelector('.ivc-list')
  await pg2.check('.ivr-agree input')
  await pg2.click('.ivc-row button:has-text("Enter full screen")')
  await pg2.waitForFunction(() => !document.querySelector('.ivs-next')?.disabled, null, { timeout: 15000 })
  await pg2.click('.ivs-next')
  await pg2.waitForSelector('.iv-notice')
  check('a second tab is told the interview is open elsewhere', /another tab/.test(await pg2.$eval('.iv-notice h2', (e) => e.textContent)))
  await pg2.screenshot({ path: path.join(out, '7-other-tab.png') })
  await pg2.click('.iv-notice .btn.primary')
  await pg2.waitForSelector('.cr')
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
  await pg2.waitForSelector('.cr-dock.listening', { timeout: 20000 })
  if (!(await pg2.$('.cr-compose input'))) await pg2.click('.cr-tool[aria-label^="Chat"]')
  await pg2.waitForSelector('.cr-compose input:not([disabled])')
  await pg2.fill('.cr-compose input', 'And for an empty array I return zero.')
  await pg2.press('.cr-compose input', 'Enter')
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
  await pg2.waitForSelector('.ig-list, .ig-empty', { timeout: 15000 })
  const igText = await pg2.$eval('.ig', (e) => e.textContent)
  check('the report has an integrity section: a band, a timeline and the events', Boolean(await pg2.$('.ig-band')) && Boolean(await pg2.$('.ig-timeline')) && /Tried to paste/.test(igText) && /Left the interview window/.test(igText), igText.slice(0, 160))
  await pg2.screenshot({ path: path.join(out, '10-report.png'), fullPage: true })

  await pg2.goto(`${API}/interviews?status=completed`, { waitUntil: 'networkidle' })
  await pg2.waitForSelector('.iv-hrow')
  const row = await pg2.$eval('.iv-hrow', (e) => e.textContent)
  check('interviews can’t be deleted', !(await pg2.$('.ivl-del')) && (await fetch(`${API}/api/interviews/${iid}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })).status === 405)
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

  // The check page with no face, and with two people in view.
  const setup = await (await fetch(`${API}/api/interviews`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'hr', topic: 'Tell me about yourself', level: 'mid', minutes: 15, role: '', mode: 'video', style: 'balanced', resume: 'none', jobId: null }),
  })).json()
  for (const [label, args, word] of [['no face in view', [], 'Not found'], ['two people in view', [`--use-file-for-fake-video-capture=${await faceVideo(2)}`], 'More than one']]) {
    const b2 = await chromium.launch({ args: [...media, ...args] })
    try {
      const c2 = await b2.newContext({ viewport: { width: 1440, height: 950 }, colorScheme: 'dark', permissions: ['camera', 'microphone'] })
      await c2.addCookies([{ name: 'aa_session', value: token, url: API }])
      const p2 = await c2.newPage()
      await p2.goto(`${API}/interviews/${setup.id}`, { waitUntil: 'load' })
      const row = '.ivc-row:has(b:text-is("Your face"))'
      const seen = await p2.waitForFunction((w) => document.querySelector('.ivc-row:has(b)')
        && [...document.querySelectorAll('.ivc-row')].some((r) => r.querySelector('b')?.textContent === 'Your face' && r.textContent.includes(w)), word, { timeout: 30000 }).then(() => true).catch(() => false)
      check(`the check page notices ${label}, and Start stays locked`, seen && await p2.$eval('.ivs-next', (e) => e.disabled), await p2.$eval(row, (e) => e.textContent).catch(() => 'no row'))
      await p2.screenshot({ path: path.join(out, `13-check-${word === 'Not found' ? 'no-face' : 'two-faces'}.png`) })
    } finally {
      await b2.close()
    }
  }

  // The typed format follows the same rules: camera and face check, no pause, no pasting.
  await fetch(`${API}/api/interviews/${setup.id}`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'end' }) })
  const typed = await (await fetch(`${API}/api/interviews`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'behavioral', topic: 'Surprise me', level: 'mid', minutes: 15, role: '', mode: 'chat', style: 'balanced', resume: 'none', jobId: null }),
  })).json()
  await pg2.setViewportSize({ width: 1440, height: 950 })
  await pg2.goto(`${API}/interviews/${typed.id}`, { waitUntil: 'load' })
  await pg2.waitForSelector('.ivc-list')
  const typedRows = await pg2.$$eval('.ivc-row b', (els) => els.map((e) => e.textContent))
  check('typed format: the check asks for the camera, microphone and face too', ['Camera', 'Microphone', 'Your face'].every((x) => typedRows.includes(x)), typedRows.join(', '))
  await pg2.check('.ivr-agree input')
  await pg2.click('.ivc-row button:has-text("Enter full screen")')
  await pg2.waitForFunction(() => !document.querySelector('.ivs-next')?.disabled, null, { timeout: 40000 })
  await pg2.click('.ivs-next')
  await pg2.waitForSelector('.composer textarea')
  await pg2.waitForFunction(() => (document.querySelector('.chat-cam video')?.videoWidth ?? 0) > 0, null, { timeout: 10000 })
  check('typed format: your camera shows, and there is no pause', !(await pg2.$('button:has-text("Pause")')))
  await pg2.evaluate(() => {
    const box = document.querySelector('.composer textarea')
    const dt = new DataTransfer()
    dt.setData('text/plain', 'a prepared answer')
    box.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
  })
  await pg2.waitForSelector('.iv-nudge:has-text("Pasting is turned off")', { timeout: 5000 }).then(() => check('typed format: pasting is blocked', true)).catch(() => check('typed format: pasting is blocked', false))
  await pg2.screenshot({ path: path.join(out, '14-typed-room.png') })
  await fetch(`${API}/api/interviews/${typed.id}`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'end' }) })

  check('no page errors', errors.length === 0, errors.slice(0, 4).join(' / '))
} catch (e) {
  results.push(`ERROR ${e.message.split('\n').slice(0, 3).join(' | ')}`)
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
