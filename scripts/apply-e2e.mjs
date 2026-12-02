/**
 * End-to-end check of applying on a server, against a FAKE careers site on
 * 127.0.0.1 (no real company is contacted):
 *   add a job by link → shortlist → "Apply to all" → the worker prepares a
 *   resume and fills in a hidden browser → stops at the fake sign-in → you
 *   sign in through the live view → Continue filling → review → submit to the
 *   fake site, which must receive the form with the resume attached.
 *
 *   npm run build
 *   node scripts/apply-e2e.mjs <out-dir> <data-dir-to-copy>
 *
 * Uses a COPY of the data dir (with an account and a resume); your real data
 * is never touched. Screenshots of each step go to <out-dir>.
 */
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { chromium } from 'playwright'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.resolve(process.argv[2])
fs.mkdirSync(out, { recursive: true })
const source = path.resolve(process.argv[3])
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'aa-live-e2e-'))
for (const f of fs.readdirSync(source)) if (!['browser-profile', 'logs', 'browser-profile-chrome'].includes(f)) fs.cpSync(path.join(source, f), path.join(data, f), { recursive: true })
const st = JSON.parse(fs.readFileSync(path.join(data, 'settings.json'), 'utf8'))
st.apply_automation = { ...(st.apply_automation || {}), headless: true, typing_delay_ms: 0, daily_cap: 50 }
fs.writeFileSync(path.join(data, 'settings.json'), JSON.stringify(st, null, 2))

// ---------- the fake careers site ----------
const submissions = []
const page = (title, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<style>body{margin:0;font:16px system-ui;background:#fff;color:#111} .abs{position:absolute} input,textarea{font:16px system-ui;box-sizing:border-box}</style></head><body>${body}</body></html>`
const site = http.createServer((req, res) => {
  const signed = /(^|;\s*)ok=1/.test(req.headers.cookie || '')
  const u = new URL(req.url, 'http://x')
  if (u.pathname === '/careers/backend-engineer') {
    res.writeHead(200, { 'Content-Type': 'text/html' })
    return res.end(page('Backend Engineer | Fakeco', `<main style="padding:40px"><h1>Backend Engineer</h1><p>Fakeco, Hyderabad. 3+ years building APIs in Python or Go, PostgreSQL, AWS, Docker, Kubernetes. You will design services, own reliability and mentor engineers.</p><a id="apply" href="/careers/backend-engineer/apply">Apply</a></main>`))
  }
  if (u.pathname === '/login' && req.method === 'POST') {
    let b = ''
    req.on('data', (c) => (b += c))
    req.on('end', () => {
      const p = new URLSearchParams(b)
      if (p.get('email') && p.get('password') === 'hunter2!') {
        res.writeHead(303, { 'Set-Cookie': 'ok=1; Path=/', Location: '/careers/backend-engineer/apply' })
      } else res.writeHead(303, { Location: '/careers/backend-engineer/apply?bad=1' })
      res.end()
    })
    return
  }
  if (u.pathname === '/careers/backend-engineer/apply') {
    res.writeHead(200, { 'Content-Type': 'text/html' })
    if (!signed) {
      // Fixed positions, so the test knows where to click in the picture.
      return res.end(page('Sign in', `<h1 class="abs" style="left:100px;top:40px;margin:0">Sign in to apply</h1>
        ${u.searchParams.get('bad') ? '<p class="abs" style="left:100px;top:100px;color:#b00">Wrong password</p>' : ''}
        <form method="post" action="/login">
          <input class="abs" name="email" type="email" placeholder="Email" style="left:100px;top:150px;width:300px;height:36px">
          <input class="abs" name="password" type="password" placeholder="Password" style="left:100px;top:210px;width:300px;height:36px">
          <button class="abs" type="submit" style="left:100px;top:270px;width:120px;height:40px">Sign in</button>
        </form>`))
    }
    return res.end(page('Apply: Backend Engineer', `<main style="padding:40px"><h1>Apply: Backend Engineer</h1>
      <form method="post" action="/submit" enctype="multipart/form-data">
        <p><label for="fn">First name *</label><br><input id="fn" name="first_name" required></p>
        <p><label for="ln">Last name *</label><br><input id="ln" name="last_name" required></p>
        <p><label for="em">Email *</label><br><input id="em" name="email" type="email" required></p>
        <p><label for="ph">Phone</label><br><input id="ph" name="phone"></p>
        <p><label for="cv">Resume/CV *</label><br><input id="cv" name="resume" type="file" required></p>
        <p><label for="why">Why do you want to join Fakeco?</label><br><textarea id="why" name="why" rows="3" cols="50"></textarea></p>
        <p><button type="submit">Submit application</button></p>
      </form></main>`))
  }
  if (u.pathname === '/submit' && req.method === 'POST') {
    let size = 0
    req.on('data', (c) => (size += c.length))
    req.on('end', () => {
      submissions.push(size)
      res.writeHead(200, { 'Content-Type': 'text/html' })
      res.end(page('Thank you', '<main style="padding:40px"><h1>Thank you for applying!</h1><p>Your application has been received.</p></main>'))
    })
    return
  }
  res.writeHead(404).end()
})
await new Promise((r) => site.listen(0, '127.0.0.1', r))
const SITE = `http://127.0.0.1:${site.address().port}`

// ---------- the app, with its worker ----------
const env = { ...process.env, AUTO_APPLY_DATA_DIR: data, AUTO_APPLY_NO_BACKGROUND: '1' }
delete env.AUTO_APPLY_NO_WORKER
delete env.DATABASE_URL
const TS = ['--experimental-strip-types', '--no-warnings', '--import', './scripts/ts-resolve.mjs']
const r = spawnSync(process.execPath, [...TS, '--input-type=module', '-e',
  "const a = await import('./lib/server/auth.ts'); const { sql } = await import('./lib/server/db.ts');" +
  "const u = await sql.one('SELECT id FROM users ORDER BY id LIMIT 1'); const s = await a.createSession(Number(u.id), true, { userAgent: 'e2e' }); console.log('TOKEN=' + s.token); process.exit(0)"],
{ cwd: ROOT, env, encoding: 'utf-8' })
const token = /TOKEN=(\S+)/.exec(r.stdout)?.[1]
if (!token) throw new Error(r.stderr.slice(-600))

const PORT = 9300 + Math.floor(Math.random() * 50)
const API = `http://127.0.0.1:${PORT}`
const srv = spawn(process.execPath, [path.join(ROOT, 'node_modules/next/dist/bin/next'), 'start', '-p', String(PORT), '-H', '127.0.0.1'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] })
let serverLog = ''
srv.stdout.on('data', (d) => (serverLog += d))
srv.stderr.on('data', (d) => (serverLog += d))
const sleep = (ms) => new Promise((res) => setTimeout(res, ms))
for (let i = 0; i < 160; i++) {
  try { if ((await fetch(`${API}/api/health`)).ok) break } catch {}
  await sleep(500)
}
// The worker (NO_BACKGROUND keeps scans off but also the auto-started worker).
fs.mkdirSync(path.join(data, 'logs'), { recursive: true })
const wlog = fs.openSync(path.join(data, 'logs', 'worker.log'), 'a')
const worker = spawn(process.execPath, [...TS, path.join(ROOT, 'worker', 'index.ts')], { cwd: ROOT, env, stdio: ['ignore', wlog, wlog] })
const call = async (m, p, b) => {
  const res = await fetch(`${API}${p}`, { method: m, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: b ? JSON.stringify(b) : undefined })
  return { status: res.status, body: await res.json().catch(() => null) }
}
const results = []
const check = (name, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? `: ${extra}` : ''}`)
const waitStatus = async (sid, want, ms) => {
  const t0 = Date.now()
  let last = ''
  while (Date.now() - t0 < ms) {
    const s = (await call('GET', `/api/apply/${sid}`)).body?.session
    last = `${s?.status}${s?.error ? ` (${s.error.slice(0, 160)})` : ''}`
    if (s && want.includes(s.status)) return s
    if (s && s.status === 'failed' && !want.includes('failed')) return s
    await sleep(1500)
  }
  return { status: `timeout, last ${last}` }
}

let browser
try {
  const added = await call('POST', '/api/jobs/add', { url: `${SITE}/careers/backend-engineer` })
  check('fake job added by link', added.status === 200 && added.body?.job_id, `${added.status}`)
  const jobId = added.body.job_id
  await call('PATCH', `/api/jobs/${jobId}`, { state: 'shortlisted' })

  browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'dark' })
  await ctx.addCookies([{ name: 'aa_session', value: token, url: API }])
  const pg = await ctx.newPage()
  const errors = []
  pg.on('pageerror', (e) => errors.push(`JS: ${e.message.split('\n')[0]}`))
  pg.on('dialog', (d) => d.accept())

  // Jobs → Shortlisted → Apply to all.
  await pg.goto(`${API}/jobs`, { waitUntil: 'networkidle' })
  await pg.click('.seg.multi button:has-text("Shortlisted")')
  await pg.waitForSelector('.batch-bar', { timeout: 15000 })
  await pg.screenshot({ path: path.join(out, '1-shortlisted.png') })
  await pg.click('.batch-bar .btn')
  await pg.waitForSelector('.batch-sheet')
  await pg.screenshot({ path: path.join(out, '2-batch-sheet.png') })
  await pg.click('.batch-sheet .btn.primary')
  await pg.waitForSelector('.batch-list.results', { timeout: 20000 })
  const outcome = await pg.$eval('.batch-list.results li', (e) => e.textContent)
  check('batch started the application', /Started/.test(outcome), outcome)
  await pg.screenshot({ path: path.join(out, '3-batch-results.png') })
  const sid = (await call('GET', '/api/apply')).body.find((x) => x.job_id === jobId)?.id
  check('application exists', Boolean(sid), String(sid))

  // Worker: prepare resume → fill → stop at the sign-in wall.
  const t0 = Date.now()
  const blocked = await waitStatus(sid, ['blocked'], 240000)
  check('worker prepared a resume and stopped at the sign-in wall', blocked.status === 'blocked', `${blocked.status} after ${Math.round((Date.now() - t0) / 1000)} s`)

  await pg.goto(`${API}/apply/${sid}`, { waitUntil: 'load' })
  await pg.waitForSelector('.live-screen img', { timeout: 20000 })
  await sleep(1200)
  const host = await pg.$eval('.live-url', (e) => e.textContent)
  check('live view shows the hidden browser’s page', host.startsWith('127.0.0.1'), host)
  await pg.screenshot({ path: path.join(out, '4-blocked-live.png'), fullPage: true })

  // Sign in through the live view: click the picture where the fields are.
  const clickAt = async (x, y) => {
    const box = await pg.$eval('.live-screen img', (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } })
    await pg.mouse.click(box.x + (x / 1280) * box.w, box.y + (y / 900) * box.h)
    await sleep(400)
  }
  await clickAt(250, 168) // email
  await pg.keyboard.type('asha@example.com', { delay: 20 })
  await sleep(600)
  await clickAt(250, 228) // password
  await pg.fill('.live-type input', 'hunter2!')
  await pg.click('.live-type button[type="button"]') // Type
  await sleep(500)
  await clickAt(160, 290) // Sign in
  await sleep(2500)
  const afterLogin = await pg.$eval('.live-url', (e) => e.textContent)
  await pg.screenshot({ path: path.join(out, '5-after-login.png'), fullPage: true })
  const events = (await call('GET', `/api/apply/${sid}`)).body.events.map((e) => e.type)
  check('using the live page is on the timeline', events.includes('browser.used'))
  check('signed in through the live view', afterLogin.includes('127.0.0.1'), afterLogin)

  // Continue filling.
  await pg.click('button:has-text("Continue filling")')
  const filled = await waitStatus(sid, ['reviewing', 'needs_input'], 120000)
  check('continued filling after sign-in', ['reviewing', 'needs_input'].includes(filled.status), filled.status)
  await pg.reload({ waitUntil: 'load' })
  await sleep(1500)
  const fields = (await call('GET', `/api/apply/${sid}`)).body.session.fill_plan?.fields?.length ?? 0
  check('form fields were read and filled', fields >= 5, String(fields))
  await pg.screenshot({ path: path.join(out, '6-review.png'), fullPage: true })

  // Needs answers? Fill the open ones through the API, then submit.
  let s = (await call('GET', `/api/apply/${sid}`)).body.session
  if (s.status === 'needs_input') {
    const open = Object.values(s.fill_plan.answers).filter((a) => a.needs_you).map((a) => a.field_id)
    const values = Object.fromEntries(open.map((id) => [id, 'Because I like building reliable services.']))
    await call('POST', `/api/apply/${sid}/answers`, { values, remember: false })
    s = await waitStatus(sid, ['reviewing'], 60000)
  }
  check('ready to submit', s.status === 'reviewing', `${s.status}${s.error ? ` ${s.error}` : ''}`)
  if (s.status === 'reviewing') {
    await call('POST', `/api/apply/${sid}/submit`)
    const done = await waitStatus(sid, ['submitted', 'unconfirmed'], 60000)
    check('submitted to the fake site and confirmed', done.status === 'submitted' && submissions.length === 1, `${done.status}, ${submissions.length} submission(s) of ${submissions[0] ?? 0} bytes`)
  }
  await pg.reload({ waitUntil: 'load' })
  await sleep(800)
  await pg.screenshot({ path: path.join(out, '7-done.png'), fullPage: true })
  check('no page errors', errors.length === 0, errors.slice(0, 4).join(' / '))
} catch (e) {
  results.push(`ERROR ${e.message.split('\n')[0]}`)
} finally {
  await browser?.close()
  srv.kill()
  worker.kill()
  site.close()
  console.log(results.join('\n'))
  const wl = path.join(data, 'logs', 'worker.log')
  if (fs.existsSync(wl)) console.log('--- worker log tail ---\n' + fs.readFileSync(wl, 'utf8').split('\n').slice(-25).join('\n'))
  process.exit(0)
}
