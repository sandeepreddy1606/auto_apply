/**
 * The automation browser: one persistent Chromium profile per user (their
 * logins persist across runs), owned by the worker. Visible by default on the
 * local app so you can watch, type, and solve CAPTCHAs. Separate from your
 * everyday browser profile. Each user's browser is separate from every other
 * user's: pages, cookies and sign-ins never cross accounts.
 *
 * No stealth or fingerprint tricks: it's a normal browser at normal speed.
 */
import type { BrowserContext, Page } from 'playwright'

import { browserKind, profileDir } from '@/lib/apply/browser-choice'
import type { BrowserKind } from '@/lib/apply/browser-choice'
import * as settingsStore from '@/lib/server/settings'
import { currentUserId, isMultiUser } from '@/lib/server/tenant'

const G = Symbol.for('autoapply.browser')
/** One user's live browser. */
type UserBrowser = {
  ctx: BrowserContext | null
  headless: boolean | null
  kind: BrowserKind | null
  launching: Promise<BrowserContext> | null
}
type State = {
  browsers: Map<number, UserBrowser>
  /** Pages by apply-session id (ids are unique across users). */
  pages: Map<number, Page>
  lastUsed: Map<number, number>
  /** Each page's idle timeout, taken from its owner's settings when it opened. */
  timeouts: Map<number, number>
  /** Hosts a session's page tried to open but the allowlist refused. */
  blocked: Map<number, Set<string>>
  /** Windows a session's page opened (e.g. "Sign in with Google"), newest last. */
  popups: Map<number, Page[]>
}
type GlobalWith = typeof globalThis & { [G]?: State }

function state(): State {
  const g = globalThis as GlobalWith
  if (!g[G]) g[G] = { browsers: new Map(), pages: new Map(), lastUsed: new Map(), timeouts: new Map(), blocked: new Map(), popups: new Map() }
  return g[G]!
}

function mine(): UserBrowser {
  const st = state()
  const uid = currentUserId()
  let b = st.browsers.get(uid)
  if (!b) {
    b = { ctx: null, headless: null, kind: null, launching: null }
    st.browsers.set(uid, b)
  }
  return b
}

export class BrowserUnavailableError extends Error {
  constructor(msg: string) {
    super(msg)
    this.name = 'BrowserUnavailableError'
  }
}

/** Domains the automation may navigate to besides the job's own site. */
const BASE_ALLOWED = [
  'greenhouse.io', 'lever.co', 'ashbyhq.com', 'workable.com', 'smartrecruiters.com', 'recruitee.com',
  'myworkdayjobs.com', 'myworkdaysite.com', 'workday.com', 'icims.com', 'taleo.net', 'successfactors.com',
  // More application systems that company career pages hand off to.
  'jobvite.com', 'oraclecloud.com', 'taleo.com', 'avature.net', 'bamboohr.com', 'breezy.hr', 'jazzhr.com',
  'applytojob.com', 'teamtailor.com', 'personio.de', 'personio.com', 'zohorecruit.com', 'zohorecruit.in',
  'freshteam.com', 'darwinbox.in', 'darwinbox.com', 'keka.com', 'eightfold.ai', 'phenompeople.com',
  'successfactors.eu', 'sapsf.com', 'jobs.lever.co', 'hire.lever.co', 'rippling.com', 'rippling-ats.com',
  'pinpointhq.com', 'comeet.com', 'comeet.co', 'gem.com', 'dover.com', 'wellfound.com', 'ultipro.com',
  'ukg.com', 'paylocity.com', 'adp.com', 'paycomonline.net', 'brassring.com', 'kenexa.com', 'hirebridge.com',
  'amazon.jobs', 'amazon.com', 'google.com', 'gstatic.com', 'recaptcha.net', 'hcaptcha.com', 'cloudflare.com',
  'challenges.cloudflare.com', 'linkedin.com', 'accounts.google.com', 'login.microsoftonline.com', 'login.live.com',
  'microsoft.com', 'microsoftonline.com', 'okta.com', 'auth0.com',
]

/** Two-part public suffixes: the registrable domain is the last three labels. */
const TWO_PART_SUFFIX = /\.(co|com|org|net|ac|gov|edu|ltd|firm|gen|ind)\.[a-z]{2}$/

function registrable(d: string): string {
  if (/^[\d.]+$/.test(d) || !d.includes('.')) return d // IPs and localhost are their own "root"
  const labels = d.split('.')
  return labels.slice(TWO_PART_SUFFIX.test(d) ? -3 : -2).join('.')
}

export function isAllowedHost(host: string, jobHost: string, extra: string[]): boolean {
  const h = host.toLowerCase().replace(/:\d+$/, '')
  const jh = jobHost.toLowerCase().replace(/:\d+$/, '')
  // The job's own registrable domain ("careers.tcs.co.in" → "tcs.co.in", not "co.in").
  const allowed = [...BASE_ALLOWED, ...extra, registrable(jh)]
  return allowed.some((d) => h === d || h.endsWith(`.${d}`))
}

/** The automation browser. `headless` overrides Settings for one use. */
export async function getContext(opts: { headless?: boolean } = {}): Promise<BrowserContext> {
  const st = mine()
  // A hosted server has no screen: always hidden (customers use the live view in the app).
  const headless = isMultiUser() ? true : opts.headless ?? settingsStore.load().apply_automation.headless
  const kind = browserKind()
  if (st.ctx && st.headless === headless && st.kind === kind) return st.ctx
  if (st.ctx) await closeContext(st)
  if (st.launching) return st.launching
  st.launching = (async () => {
    let chromium: typeof import('playwright').chromium
    try {
      ;({ chromium } = await import('playwright'))
    } catch {
      throw new BrowserUnavailableError('Playwright is not installed. Run npm install, then install Chromium from Settings → Setup & health.')
    }
    try {
      const ctx = await chromium.launchPersistentContext(profileDir(kind), {
        // Hidden runs use the full browser in its new headless mode — the same
        // program that holds your Google sign-in — not the stripped-down shell.
        ...(kind === 'chrome' ? { channel: 'chrome' } : headless ? { channel: 'chromium' } : {}),
        headless,
        viewport: headless ? { width: 1280, height: 900 } : null,
        acceptDownloads: false,
        args: headless ? [] : ['--start-maximized'],
      })
      ctx.on('close', () => {
        if (st.ctx === ctx) st.ctx = null
        forgetPagesOf(ctx)
      })
      st.ctx = ctx
      st.headless = headless
      st.kind = kind
      return ctx
    } catch (e) {
      const msg = (e as Error).message
      if (/Executable doesn't exist|browserType\.launch/i.test(msg)) {
        throw new BrowserUnavailableError('Chromium for Playwright is not installed. Install it from Settings → Setup & health.')
      }
      if (/user data directory is already in use|ProcessSingleton/i.test(msg)) {
        throw new BrowserUnavailableError('The automation browser profile is open in another window. Close it and try again.')
      }
      throw new BrowserUnavailableError(`Couldn't start the browser: ${msg.split('\n')[0]}`)
    } finally {
      st.launching = null
    }
  })()
  return st.launching
}

export async function pageFor(sessionId: number): Promise<Page | null> {
  const p = state().pages.get(sessionId)
  if (p && !p.isClosed()) {
    state().lastUsed.set(sessionId, Date.now())
    return p
  }
  return null
}

/** Block top-level navigations to unexpected sites (frames/resources are allowed so pages render). */
async function guard(page: Page, sessionId: number, jobHost: string): Promise<void> {
  const extra = settingsStore.load().apply_automation.extra_domains
  await page.route('**/*', (route) => {
    const req = route.request()
    if (req.isNavigationRequest() && req.frame() === page.mainFrame()) {
      try {
        const host = new URL(req.url()).hostname
        if (host && !isAllowedHost(host, jobHost, extra)) {
          const st = state()
          if (!st.blocked.has(sessionId)) st.blocked.set(sessionId, new Set())
          st.blocked.get(sessionId)!.add(host)
          return route.abort('blockedbyclient')
        }
      } catch {
        /* data:, about: */
      }
    }
    return route.continue()
  })
}

function track(sessionId: number, page: Page): void {
  state().pages.set(sessionId, page)
  state().lastUsed.set(sessionId, Date.now())
  state().timeouts.set(sessionId, settingsStore.load().apply_automation.session_timeout_min * 60_000)
  page.on('close', () => {
    if (state().pages.get(sessionId) === page) state().pages.delete(sessionId)
  })
  page.on('popup', (pop) => {
    const st = state()
    const list = (st.popups.get(sessionId) ?? []).filter((x) => !x.isClosed())
    list.push(pop)
    st.popups.set(sessionId, list.slice(-3))
    pop.on('close', () => st.popups.set(sessionId, (st.popups.get(sessionId) ?? []).filter((x) => x !== pop)))
  })
}

/**
 * What the live view shows for a session: an open sign-in popup if there is
 * one (that's where you need to act), else the application page.
 */
export function activePage(sessionId: number): Page | null {
  const st = state()
  const pop = (st.popups.get(sessionId) ?? []).filter((x) => !x.isClosed()).at(-1)
  if (pop) return pop
  const p = st.pages.get(sessionId)
  if (p && !p.isClosed()) {
    st.lastUsed.set(sessionId, Date.now())
    return p
  }
  return null
}

/** Whether the automation browser is hidden for the current user (so only the live view shows it). */
export function runsHidden(): boolean {
  return isMultiUser() || settingsStore.load().apply_automation.headless
}

export async function newPageFor(sessionId: number, jobUrl: string): Promise<Page> {
  const existing = await pageFor(sessionId)
  if (existing) return existing
  const ctx = await getContext()
  const page = await ctx.newPage()
  state().blocked.delete(sessionId)
  await guard(page, sessionId, new URL(jobUrl).hostname)
  track(sessionId, page)
  return page
}

/**
 * The job page opened the application in a new tab ("Apply" with
 * target=_blank): make that tab this session's page, with the same guard.
 */
export async function adoptPage(sessionId: number, page: Page, jobUrl: string): Promise<Page> {
  const old = state().pages.get(sessionId)
  await guard(page, sessionId, new URL(jobUrl).hostname)
  track(sessionId, page)
  if (old && old !== page && !old.isClosed()) await old.close().catch(() => {})
  return page
}

/** Sites this session's page was stopped from opening (for the "blocked" message). */
export function blockedHosts(sessionId: number): string[] {
  return [...(state().blocked.get(sessionId) ?? [])]
}

export async function closePage(sessionId: number): Promise<void> {
  const p = state().pages.get(sessionId)
  state().pages.delete(sessionId)
  for (const pop of state().popups.get(sessionId) ?? []) if (!pop.isClosed()) await pop.close().catch(() => {})
  state().popups.delete(sessionId)
  if (p && !p.isClosed()) await p.close().catch(() => {})
}

/** Close pages idle longer than their owner's session timeout (worker maintenance, all users). */
export async function reapIdle(): Promise<number> {
  const st = state()
  let n = 0
  for (const [sid, at] of st.lastUsed) {
    if (Date.now() - at > (st.timeouts.get(sid) ?? 30 * 60_000)) {
      await closePage(sid)
      st.lastUsed.delete(sid)
      st.timeouts.delete(sid)
      n++
    }
  }
  return n
}

function forgetPagesOf(ctx: BrowserContext): void {
  for (const [sid, p] of state().pages) if (p.context() === ctx) state().pages.delete(sid)
}

async function closeContext(b: UserBrowser): Promise<void> {
  const ctx = b.ctx
  b.ctx = null
  if (!ctx) return
  forgetPagesOf(ctx)
  await ctx.close().catch(() => {})
}

/** Close every user's browser (worker shutdown). */
export async function closeAll(): Promise<void> {
  const st = state()
  for (const b of st.browsers.values()) await closeContext(b)
  st.pages.clear()
}

/**
 * Render a JS-heavy page and return its HTML (used by the background JD
 * fetcher). Uses its own short-lived headless browser — never the visible
 * automation profile, so background work can't pop windows up on your screen.
 */
export async function renderPage(url: string): Promise<string> {
  const { chromium } = await import('playwright')
  const b = await chromium.launch({ headless: true })
  try {
    const page = await b.newPage()
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 })
    await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {})
    return await page.content()
  } finally {
    await b.close().catch(() => {})
  }
}

/** Settings → Apply automation → "Open to sign in": a blank tab in the automation profile. */
export async function openProfileWindow(url = 'about:blank'): Promise<void> {
  const ctx = await getContext()
  const page = await ctx.newPage()
  if (url !== 'about:blank') await page.goto(url).catch(() => {})
  await page.bringToFront().catch(() => {})
}
