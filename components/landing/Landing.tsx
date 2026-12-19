'use client'

/**
 * The landing page (/ when signed out). It opens as the first interview
 * question: pick the role you're going after and the panel lays out the path
 * Kadamly builds for it. Every company, score and line in that panel is an
 * example and says so; prices and features are the product's own.
 */
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

import BrandMark from '@/components/BrandMark'
import { ArrowRightIcon, CheckIcon } from '@/components/Icons'

// ---------- the opening: roles and what Kadamly lines up for each (examples) ----------

interface RoleView {
  id: string
  label: string
  jobs: [string, string, number][]
  before: string
  after: string
  question: string
  course: [string, string]
}

const ROLES: RoleView[] = [
  {
    id: 'backend', label: 'Backend engineer',
    jobs: [['Backend Engineer, Payments', 'Northwind Pay', 91], ['SDE II, Platform', 'Ladderline', 87], ['Software Engineer, APIs', 'Lattice Cloud', 84]],
    before: 'Built REST APIs in Java', after: 'Built Spring Boot payment APIs with safe, idempotent retries',
    question: 'Walk me through how you’d make a payment retry safe.',
    course: ['System Design', 'Back-of-the-envelope estimation'],
  },
  {
    id: 'frontend', label: 'Frontend engineer',
    jobs: [['Frontend Engineer, Checkout', 'Brightcart', 90], ['UI Engineer, Design System', 'Fernway', 86], ['Software Engineer, Web', 'Kitebook', 82]],
    before: 'Worked on the React UI', after: 'Built the React checkout flow with server rendering and accessibility checks',
    question: 'How would you keep a large React app fast as it grows?',
    course: ['Interview Patterns (Python)', 'Arrays & hashing'],
  },
  {
    id: 'fullstack', label: 'Full stack',
    jobs: [['Full-Stack Engineer', 'Openroot', 89], ['Software Engineer, Product', 'Pebble Health', 85], ['SDE I, Growth', 'Monsoon Labs', 81]],
    before: 'Made a web app for the team', after: 'Shipped a Next.js and Postgres app that three teams use daily',
    question: 'Design the data model for a team task tracker.',
    course: ['System Design', 'Worked example: a photo-sharing app'],
  },
  {
    id: 'data', label: 'Data engineer',
    jobs: [['Data Engineer, Pipelines', 'Tidewater', 88], ['Analytics Engineer', 'Quarry', 84], ['Data Platform Engineer', 'Ninefold', 80]],
    before: 'Wrote ETL scripts', after: 'Moved nightly ETL to incremental Spark jobs with data-quality checks',
    question: 'How would you backfill a table without double counting?',
    course: ['Interview Patterns (Python)', 'Big-O in 20 minutes'],
  },
  {
    id: 'ml', label: 'ML engineer',
    jobs: [['ML Engineer, Ranking', 'Lumen Search', 87], ['Applied Scientist', 'Orbitly', 83], ['ML Platform Engineer', 'Cedar AI', 80]],
    before: 'Trained models', after: 'Shipped a ranking model with an offline-to-online evaluation loop',
    question: 'Your offline metric went up but clicks went down. Why?',
    course: ['Data Structures and Algorithms with Java', 'Binary search'],
  },
]

const otherView = (label: string): RoleView => ({
  id: 'other', label,
  jobs: [[label, 'a company you follow', 90], [label, 'another company you follow', 86], [label, 'a third one', 83]],
  before: 'Responsible for day-to-day work', after: 'Rewritten around what this job asks for, in your own facts',
  question: 'Tell me about a project you’re proud of, and what you’d do differently.',
  course: ['Interview Patterns (Python)', 'How to solve a problem in an interview'],
})

/** One line typed in like a caption, once per answer. Instant when motion is reduced. */
function useCaption(text: string): string {
  const [shown, setShown] = useState(text)
  useEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(text)
      return
    }
    let i = 0
    setShown('')
    const id = window.setInterval(() => {
      i += 2
      setShown(text.slice(0, i))
      if (i >= text.length) window.clearInterval(id)
    }, 18)
    return () => window.clearInterval(id)
  }, [text])
  return shown
}

function signupHref(role: string): string {
  return `/signup?role=${encodeURIComponent(role)}`
}

// ---------- pieces ----------

function Nav() {
  return (
    <header className="ld-nav">
      <div className="ld-wrap ld-nav-in">
        <a className="ld-brand" href="/" aria-label="Kadamly home"><BrandMark className="ld-mark" />kadamly</a>
        <nav aria-label="On this page">
          <a href="#jobs">Jobs</a>
          <a href="#interviews">Interviews</a>
          <a href="#courses">Courses</a>
          <a href="#pricing">Pricing</a>
          <a href="#companies">For companies</a>
        </nav>
        <div className="ld-nav-act">
          <a className="ld-link" href="/login">Sign in</a>
          <a className="ld-btn sm" href="/signup">Start free</a>
        </div>
      </div>
    </header>
  )
}

function Opening() {
  const [pick, setPick] = useState('backend')
  const [other, setOther] = useState('')
  const otherRef = useRef<HTMLInputElement>(null)
  const view = pick === 'other' ? otherView(other.trim() || 'Your role') : ROLES.find((r) => r.id === pick)!
  const caption = useCaption(`${view.label} · what Kadamly lines up`)
  const roleForSignup = pick === 'other' ? other.trim() : view.label

  return (
    <section className="ld-open" aria-labelledby="ld-q">
      <div className="ld-wrap ld-open-in">
        <div className="ld-ask">
          <h1 id="ld-q">Which role are you going after <em>next?</em></h1>
          <p className="ld-lead">
            Answer once. Kadamly finds the openings on companies’ own career pages, fits your resume to each one,
            fills the application for you to approve, practises the interview with you and teaches what’s missing.
          </p>
          <div className="ld-chips" role="radiogroup" aria-label="The role you’re going after">
            {ROLES.map((r) => (
              <button key={r.id} role="radio" aria-checked={pick === r.id} className={pick === r.id ? 'on' : ''} onClick={() => setPick(r.id)}>
                {r.label}
              </button>
            ))}
            <button
              role="radio"
              aria-checked={pick === 'other'}
              className={pick === 'other' ? 'on' : ''}
              onClick={() => { setPick('other'); window.setTimeout(() => otherRef.current?.focus(), 0) }}
            >
              Something else
            </button>
          </div>
          {pick === 'other' && (
            <label className="ld-other">
              <span>Your role</span>
              <input ref={otherRef} value={other} onChange={(e) => setOther(e.target.value)} placeholder="Product designer, SRE, QA engineer…" maxLength={60} />
            </label>
          )}
          <div className="ld-go">
            <a className="ld-btn ld-cta" href={signupHref(roleForSignup)}>
              Start free{roleForSignup ? <> as a {roleForSignup.length > 24 ? 'candidate' : roleForSignup.toLowerCase()}</> : null}<ArrowRightIcon />
            </a>
            <span>Free plan · Pro <b>₹399</b> a month · <a href="#pricing">See prices</a></span>
          </div>
        </div>

        <aside className="ld-panel" aria-live="polite" aria-label={`What Kadamly lines up for ${view.label}`}>
          <p className="ld-panel-head"><span>{caption}<i aria-hidden="true" /></span><em>Example</em></p>
          <div className="ld-pcard" key={`jobs-${view.id}-${view.label}`}>
            <p className="ld-k">Openings from career pages you follow, scored for you</p>
            <ul className="ld-jobs">
              {view.jobs.map(([title, co, score], i) => (
                <li key={i} style={{ animationDelay: `${0.1 + i * 0.08}s` }}>
                  <span><b>{title}</b><small>{co}</small></span>
                  <strong>{score}</strong>
                </li>
              ))}
            </ul>
          </div>
          <div className="ld-two" key={`two-${view.id}`}>
            <div className="ld-pcard">
              <p className="ld-k">Your resume, fitted to the first one</p>
              <p className="ld-diff"><del>{view.before}</del><ins>{view.after}</ins></p>
            </div>
            <div className="ld-pcard">
              <p className="ld-k">Your mock interview asks</p>
              <p className="ld-say">“{view.question}”</p>
            </div>
          </div>
          <div className="ld-pcard ld-course" key={`course-${view.id}`}>
            <p className="ld-k">Course · {view.course[0]}</p>
            <p className="ld-say">{view.course[1]}</p>
          </div>
        </aside>
      </div>
    </section>
  )
}

const STEPS: [string, string][] = [
  ['Find', 'Openings from the career pages you choose, checked on a schedule.'],
  ['Fit', 'Each one scored against your roles, skills, experience and places.'],
  ['Tailor', 'Your resume rewritten for the job, from your own facts.'],
  ['Apply', 'The form filled in a real browser. You approve, it’s sent.'],
  ['Practise', 'An interviewer that speaks, follows up and debriefs you.'],
  ['Learn', 'Courses where you prove it by writing code that passes tests.'],
]

function Staircase() {
  return (
    <section className="ld-sec ld-stair-sec" id="path" aria-labelledby="ld-path">
      <div className="ld-wrap">
        <h2 id="ld-path" className="ld-h2">Every step to the offer, in one place.</h2>
        <p className="ld-sub">No job boards, resume editors, spreadsheets and practice sites to juggle. One climb, and you can see where you are on it.</p>
        <ol className="ld-stairs">
          {STEPS.map(([verb, line], i) => (
            <li key={verb} style={{ ['--i' as string]: i }}>
              <b>{verb}</b>
              <span>{line}</span>
            </li>
          ))}
          <li className="ld-top" style={{ ['--i' as string]: STEPS.length }}>
            <span className="ld-dot" aria-hidden="true" />
            <b>The offer</b>
          </li>
        </ol>
      </div>
    </section>
  )
}

function Split({ id, title, children, figure, flip, dark }: { id: string; title: ReactNode; children: ReactNode; figure: ReactNode; flip?: boolean; dark?: boolean }) {
  return (
    <section className={`ld-sec ld-split-sec ${dark ? 'dark' : ''}`} id={id} aria-labelledby={`${id}-h`}>
      <div className={`ld-wrap ld-split ${flip ? 'flip' : ''}`}>
        <div className="ld-copy">
          <h2 id={`${id}-h`} className="ld-h2">{title}</h2>
          {children}
        </div>
        <div className="ld-fig">{figure}</div>
      </div>
    </section>
  )
}

const Ticks = ({ items }: { items: ReactNode[] }) => (
  <ul className="ld-ticks">{items.map((x, i) => <li key={i}><CheckIcon />{x}</li>)}</ul>
)

function JobFigure() {
  const rows: [string, string, number][] = [
    ['Role', 'Matches “Backend Engineer”', 100],
    ['Skills', '7 of 9 on your resume', 78],
    ['Experience', '2 years asked, you have 2', 100],
    ['Location', 'Bengaluru or remote', 100],
    ['Freshness', 'Posted 3 days ago', 82],
  ]
  return (
    <div className="ld-card ld-jobfig">
      <div className="ld-jobtop">
        <span className="ld-score">91</span>
        <div><b>Backend Engineer, Payments</b><small>Northwind Pay · Remote · from their Greenhouse page</small></div>
      </div>
      <dl>
        {rows.map(([k, v, w]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd><i aria-hidden="true"><s style={{ width: `${w}%` }} /></i></div>
        ))}
      </dl>
      <p className="ld-cap">Example match. Every job you see is scored like this.</p>
    </div>
  )
}

function ApplyFigure() {
  return (
    <div className="ld-card ld-applyfig">
      <p className="ld-browser"><i /><i /><i /><span>careers.northwindpay.example/apply</span></p>
      <div className="ld-fields">
        {[['Full name', 'Asha Rao'], ['Email', 'asha@example.com'], ['Notice period', '30 days'], ['Resume', 'Asha_Rao_Northwind.pdf']].map(([k, v]) => (
          <label key={k}><span>{k}</span><em>{v}</em></label>
        ))}
      </div>
      <div className="ld-approve">
        <p><b>Ready for you.</b> 12 fields filled from your profile and saved answers.</p>
        <span className="ld-btn sm">Review and submit</span>
      </div>
      <p className="ld-cap">Example application. Nothing is sent until you press submit.</p>
    </div>
  )
}

function InterviewFigure() {
  return (
    <div className="ld-room">
      <div className="ld-stage">
        <span className="ld-avatar" aria-hidden="true"><BrandMark className="ld-mark" /></span>
        <p className="ld-caption">“Good. Now suppose the payment provider times out after charging the card. What does your retry do?”</p>
        <p className="ld-turn"><span aria-hidden="true" />Your turn · speak or type</p>
      </div>
      <div className="ld-debrief">
        <p className="ld-k">Debrief · answer 3 of 6</p>
        <p><b>Strong:</b> you named idempotency keys before being asked.</p>
        <p><b>Missing:</b> what the client sees while the retry is in flight.</p>
      </div>
      <p className="ld-cap">Example interview and debrief.</p>
    </div>
  )
}

function CourseFigure() {
  const N = 16
  const rows = [[0, 15, 7], [8, 15, 11], [8, 10, 9], [10, 10, 10]]
  return (
    <div className="ld-card ld-coursefig">
      <ol className="ld-stages" aria-label="The five stages of a topic">
        {['Read', 'Watch it run', 'Write it', 'Test it', 'Quiz'].map((s, i) => <li key={s} className={i < 2 ? 'done' : i === 2 ? 'on' : ''}><span>{i < 2 ? <CheckIcon /> : i + 1}</span>{s}</li>)}
      </ol>
      <div className="ld-halving" aria-hidden="true">
        {rows.map(([lo, hi, mid], r) => (
          <div key={r}>{Array.from({ length: N }, (_, k) => {
            const last = r === rows.length - 1
            const cls = k === 10 && (last || (k >= lo && k <= hi)) ? 'goal' : last ? 'out' : k === mid ? 'mid' : k >= lo && k <= hi ? 'in' : 'out'
            return <i key={k} className={cls} />
          })}</div>
        ))}
      </div>
      <p className="ld-fact"><b>Found in 4 checks.</b> A linear search would have needed 11.</p>
      <p className="ld-cap">From the Binary search topic, Data Structures and Algorithms with Java.</p>
    </div>
  )
}

const COURSES: [string, string, string][] = [
  ['Interview Patterns (Python)', '14 modules · 31 lessons · 128 problems', 'The patterns behind most coding interview questions.'],
  ['Data Structures and Algorithms with Java', '31 modules · 134 topics · Java runs in your browser', 'From your first Java program to interview-level problems. Searching is open now; the rest is being written.'],
  ['System Design', '9 modules · 20 lessons', 'Design systems that scale, and explain the trade-offs out loud.'],
]

function Pricing() {
  return (
    <section className="ld-sec" id="pricing" aria-labelledby="ld-price">
      <div className="ld-wrap">
        <h2 id="ld-price" className="ld-h2">Start free. Go Pro when the search gets serious.</h2>
        <p className="ld-sub">Two plans, priced in rupees, shown before you sign up.</p>
        <div className="ld-plans">
          <article className="ld-plan">
            <h3>Free</h3>
            <p className="ld-amt"><b>₹0</b><span>a month</span></p>
            <Ticks items={['Jobs from 5 companies you choose', '3 tailored resumes a month', '1 AI mock interview a month', 'The first module of every course']} />
            <a className="ld-btn ghost" href="/signup">Start free</a>
          </article>
          <article className="ld-plan pro">
            <h3>Kadamly Pro</h3>
            <p className="ld-amt"><b>₹399</b><span>a month</span></p>
            <Ticks items={['Unlimited companies and jobs', 'Unlimited tailored resumes', 'Assisted applying and tracking', '20 AI mock interviews a month', 'Every course']} />
            <a className="ld-btn" href="/signup?plan=pro">Choose Pro</a>
          </article>
          <article className="ld-plan co">
            <h3>Companies</h3>
            <p className="ld-amt"><b>Let’s talk</b><span>priced for your hiring</span></p>
            <Ticks items={['AI screening interviews with debriefs', 'Hiring from Kadamly users', 'Campus and team training', 'Interview rounds built for your role']} />
            <a className="ld-btn ghost" href="#companies">Talk to us</a>
          </article>
        </div>
      </div>
    </section>
  )
}

const TOPICS: [string, string, string][] = [
  ['screening', 'AI screening interviews', 'Kadamly runs the first round (coding, behavioral or HR screening) and you read the debriefs.'],
  ['hiring', 'Hiring from Kadamly users', 'Reach people preparing for exactly the roles you’re opening.'],
  ['training', 'Campus and team training', 'Courses and mock interviews for a batch of students or new hires.'],
  ['custom', 'Custom interview rounds', 'Rounds built around your role, your stack and your questions.'],
]
const SIZES = ['1–50', '51–200', '201–1,000', '1,000+']

function Companies() {
  const [topics, setTopics] = useState<string[]>([])
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const body = {
      name: f.get('name'), email: f.get('email'), company: f.get('company'), role: f.get('role'),
      size: f.get('size'), message: f.get('message'), website: f.get('website'), topics,
    }
    // Checked here, in the order of the form, so one message says what to fix next.
    const text = (k: string) => String(f.get(k) ?? '').trim()
    const problem = !topics.length ? 'Pick at least one thing you’d like to talk about.'
      : !text('name') ? 'Tell us your name.'
        : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text('email')) ? 'Enter a work email we can reply to.'
          : !text('company') ? 'Tell us your company.'
            : null
    if (problem) return setError(problem)
    setError(null)
    setState('sending')
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { detail?: string }).detail || 'That didn’t go through. Please try again.')
      setState('sent')
    } catch (err) {
      setError((err as Error).message)
      setState('idle')
    }
  }

  return (
    <section className="ld-sec ld-co" id="companies" aria-labelledby="ld-co-h">
      <div className="ld-wrap ld-co-in">
        <div className="ld-copy">
          <h2 id="ld-co-h" className="ld-h2">Hiring? Let Kadamly run your first round.</h2>
          <p className="ld-sub">The same interviewer job seekers practise with can screen your candidates, and the people climbing toward an offer are the ones you want to meet.</p>
          <dl className="ld-offers">
            {TOPICS.map(([id, t, d]) => <div key={id}><dt>{t}</dt><dd>{d}</dd></div>)}
          </dl>
        </div>
        <div className="ld-form-wrap">
          {state === 'sent' ? (
            <div className="ld-sent" role="status">
              <span aria-hidden="true"><CheckIcon /></span>
              <h3>Thanks, it’s with us.</h3>
              <p>We’ll reply to the email you gave.</p>
            </div>
          ) : (
            <form className="ld-form" onSubmit={submit} noValidate>
              <h3>Tell us what you need</h3>
              <fieldset>
                <legend>Talk about</legend>
                <div className="ld-topics">
                  {TOPICS.map(([id, t]) => (
                    <label key={id} className={topics.includes(id) ? 'on' : ''}>
                      <input type="checkbox" checked={topics.includes(id)} onChange={(e) => setTopics((x) => (e.target.checked ? [...x, id] : x.filter((y) => y !== id)))} />
                      {t}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="ld-grid">
                <label><span>Your name</span><input name="name" required autoComplete="name" maxLength={80} /></label>
                <label><span>Work email</span><input name="email" type="email" required autoComplete="email" maxLength={254} /></label>
                <label><span>Company</span><input name="company" required autoComplete="organization" maxLength={120} /></label>
                <label><span>Your role <small>optional</small></span><input name="role" autoComplete="organization-title" maxLength={80} /></label>
                <label className="wide"><span>Team size</span>
                  <select name="size" defaultValue=""><option value="">Choose…</option>{SIZES.map((s) => <option key={s} value={s}>{s} people</option>)}</select>
                </label>
                <label className="wide"><span>Anything we should know <small>optional</small></span><textarea name="message" rows={3} maxLength={2000} placeholder="Roles you’re hiring for, how many candidates, when you start…" /></label>
                <label className="ld-hp" aria-hidden="true"><span>Website</span><input name="website" tabIndex={-1} autoComplete="off" /></label>
              </div>
              {error && <p className="ld-err" role="alert">{error}</p>}
              <button className="ld-btn" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send to Kadamly'}<ArrowRightIcon /></button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}

const FAQ: [string, ReactNode][] = [
  ['Does Kadamly apply for me without asking?', 'No. It fills the application in a real browser from your profile and saved answers, then stops. You review every field, and nothing is submitted until you approve it.'],
  ['Where do the jobs come from?', 'The career pages of the companies you choose: Greenhouse, Lever, Ashby, Workday, Workable, SmartRecruiters and more, plus searches on Amazon, Google and Microsoft by your roles and locations.'],
  ['What happens when a site asks me to sign in or solve a CAPTCHA?', 'Kadamly hands it to you. It never tries to get around a login or a CAPTCHA.'],
  ['Who can see my resume and interviews?', 'Only you. Your jobs, resumes, applications and interviews are private to your account.'],
  ['Do I have to start from scratch?', 'No. Upload or paste the resume you have. Kadamly reads it, suggests roles, places and companies, and you fix only what’s wrong.'],
]

function Faq() {
  return (
    <section className="ld-sec" aria-labelledby="ld-faq">
      <div className="ld-wrap ld-faq">
        <h2 id="ld-faq" className="ld-h2">Questions people ask first</h2>
        <div>
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function Close() {
  return (
    <section className="ld-close" aria-labelledby="ld-close-h">
      <div className="ld-wrap ld-close-in">
        <BrandMark className="ld-close-mark" />
        <h2 id="ld-close-h">Your next step is a free account.</h2>
        <p>Upload your resume, pick your roles, and the first jobs are scored for you within minutes.</p>
        <div className="ld-go center">
          <a className="ld-btn" href="/signup">Start free<ArrowRightIcon /></a>
          <a className="ld-link" href="/login">I already have an account</a>
        </div>
      </div>
    </section>
  )
}

export default function Landing() {
  return (
    <div className="ld">
      <Nav />
      <main>
        <Opening />
        <Staircase />
        <Split id="jobs" title="Jobs from the companies’ own career pages." figure={<JobFigure />}>
          <p className="ld-p">Add the companies you’d love to work at. Kadamly checks their career pages on a schedule and scores every opening against your target roles, skills, experience and locations, so the best fits are on top.</p>
          <Ticks items={['Greenhouse, Lever, Ashby, Workday, Workable, SmartRecruiters and more', 'Amazon, Google and Microsoft searched by your roles and places', 'Filters for experience, work mode, job type, seniority and salary']} />
        </Split>
        <Split id="apply" title="It fills the form. You press submit." figure={<ApplyFigure />} flip>
          <p className="ld-p">Your resume is fitted to the job first. Then Kadamly fills the application in a real browser from your profile and the answers you’ve saved, and stops for you to check every field.</p>
          <Ticks items={['A resume rewritten for each job, from your own facts', 'Answers you’ve given once are reused next time', 'Every application tracked from started to offer']} />
        </Split>
        <Split id="interviews" title="Practise with an interviewer that listens." figure={<InterviewFigure />} dark>
          <p className="ld-p">It speaks, shows live captions, asks follow-ups and gives hints when you’re stuck. Afterwards you get a debrief answer by answer, the transcript, and a retake on your weakest area.</p>
          <Ticks items={['Coding, behavioral, resume deep-dive, role knowledge and HR screening rounds', 'A code editor that runs Python and JavaScript', 'Built around your resume and the job you want']} />
        </Split>
        <Split id="courses" title="Courses you finish by doing, not reading." figure={<CourseFigure />} flip>
          <p className="ld-p">Each topic is five short steps. You read the idea, watch it run and predict each move, write it yourself, pass the tests and the quiz. A topic counts as learned only when you’ve shown it.</p>
          <ul className="ld-courses">
            {COURSES.map(([t, meta, d]) => <li key={t}><b>{t}</b><small>{meta}</small><span>{d}</span></li>)}
          </ul>
        </Split>
        <Pricing />
        <Companies />
        <Faq />
        <Close />
      </main>
      <footer className="ld-foot">
        <div className="ld-wrap ld-foot-in">
          <p className="ld-brand"><BrandMark className="ld-mark" />kadamly</p>
          <p className="ld-tag">Step by step to the offer.</p>
          <nav aria-label="Footer">
            <a href="#pricing">Pricing</a>
            <a href="#companies">For companies</a>
            <a href="/login">Sign in</a>
            <a href="/signup">Create an account</a>
          </nav>
          <p className="ld-copy-r">© {new Date().getFullYear()} Kadamly</p>
        </div>
      </footer>
    </div>
  )
}
