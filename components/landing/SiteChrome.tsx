/**
 * The public site's header and footer: shared by the landing page and the
 * Privacy, Terms and Refunds pages. Links point at "/#section" so they work
 * from every public page.
 */
import BrandMark from '@/components/BrandMark'

export function SiteNav() {
  return (
    <header className="ld-nav">
      <div className="ld-wrap ld-nav-in">
        <a className="ld-brand" href="/" aria-label="Kadamly home"><BrandMark className="ld-mark" />kadamly</a>
        <nav aria-label="Site">
          <a href="/#jobs">Jobs</a>
          <a href="/#interviews">Interviews</a>
          <a href="/#courses">Courses</a>
          <a href="/#pricing">Pricing</a>
          <a href="/#companies">For companies</a>
        </nav>
        <div className="ld-nav-act">
          <a className="ld-link" href="/login">Sign in</a>
          <a className="ld-btn sm" href="/signup">Start free</a>
        </div>
      </div>
    </header>
  )
}

const COLUMNS: { title: string; links: [string, string][] }[] = [
  {
    title: 'Product',
    links: [
      ['Jobs from career pages', '/#jobs'],
      ['Assisted applying', '/#apply'],
      ['AI mock interviews', '/#interviews'],
      ['Courses', '/#courses'],
      ['Pricing', '/#pricing'],
    ],
  },
  {
    title: 'For companies',
    links: [
      ['AI screening interviews', '/#companies'],
      ['Hiring from Kadamly users', '/#companies'],
      ['Campus and team training', '/#companies'],
      ['Custom interview rounds', '/#companies'],
      ['Talk to us', '/#companies'],
    ],
  },
  {
    title: 'Account',
    links: [
      ['Create a free account', '/signup'],
      ['Sign in', '/login'],
      ['Forgot your password', '/forgot'],
    ],
  },
  {
    title: 'Legal',
    links: [
      ['Privacy policy', '/privacy'],
      ['Terms of service', '/terms'],
      ['Refunds and cancellation', '/refunds'],
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="kf">
      <div className="kf-wrap">
        <div className="kf-grid">
          <div className="kf-brand">
            <a className="kf-logo" href="#top">
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <rect width="40" height="40" rx="8" fill="#2A62D6" />
                <path d="M8 30h7v-6h7v-6h7" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="30" cy="11" r="3.4" fill="#FFFFFF" />
              </svg>
              <span>kadamly</span>
            </a>
            <p className="kf-tag">Step by step to the offer.</p>
            <p className="kf-about">
              Jobs from companies’ own career pages, a resume fitted to each one, applications you approve,
              interview practice and courses, in one place.
            </p>
            <div className="kf-go">
              <a className="kf-btn" href="/signup">Start free</a>
              <span>Pro is ₹399 a month</span>
            </div>
          </div>

          {COLUMNS.map((c) => (
            <nav key={c.title} className="kf-col" aria-label={c.title}>
              <h3>{c.title}</h3>
              {c.links.map(([label, href]) => <a key={label} href={href}>{label}</a>)}
            </nav>
          ))}
        </div>

        <div className="kf-base">
          <span>© {new Date().getFullYear()} Kadamly. All rights reserved.</span>
          <span>Made in India</span>
          <span>Prices are in Indian rupees</span>
          <a href="#top">Back to top</a>
        </div>
      </div>

      {/* The wordmark, huge and nearly black; each letter lights up blue under the pointer. */}
      <div className="kf-ghost" aria-hidden="true">
        <span>{'kadamly'.split('').map((ch, i) => <span key={i}>{ch}</span>)}</span>
        <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 35h10.5v-9.5h10.5v-9.5h9.5" />
          <circle cx="33" cy="5.5" r="2.2" fill="currentColor" />
        </svg>
      </div>
    </footer>
  )
}
