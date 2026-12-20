import type { Metadata } from 'next'

import LegalPage from '@/components/landing/LegalPage'
import type { LegalSection } from '@/components/landing/LegalPage'

export const metadata: Metadata = {
  title: 'Terms of service · Kadamly',
  description: 'The terms for using Kadamly: your account, applying, AI-written content, interviews, courses, plans and payments.',
}

const sections: LegalSection[] = [
  {
    id: 'agreement', title: 'This agreement',
    body: <p>These terms are an agreement between you and Kadamly. By creating an account or using Kadamly you accept them. If you use Kadamly for a company, you accept them for that company too.</p>,
  },
  {
    id: 'service', title: 'What Kadamly does',
    body: <p>Kadamly finds jobs on the career pages you choose and scores them for you, fits your resume to a job, fills application forms for you to review and submit, tracks your applications, runs AI mock interviews with debriefs, and teaches through interactive courses. We keep improving it, so features may change.</p>,
  },
  {
    id: 'account', title: 'Your account',
    body: (
      <ul>
        <li>Give accurate details, keep your password and recovery code safe, and don’t share your account. One account is for one person.</li>
        <li>You must be 18 or over, or have the consent of a parent or guardian.</li>
        <li>You’re responsible for what happens in your account. Tell us at once if you think someone else has used it.</li>
      </ul>
    ),
  },
  {
    id: 'applying', title: 'Applying for jobs',
    body: (
      <ul>
        <li>Kadamly fills an application and stops. You review it, and nothing is submitted until you approve it, so what you submit is your responsibility.</li>
        <li>Job details come from companies’ own sites and can be wrong, incomplete or out of date. Scores are our estimate of fit, not a promise.</li>
        <li>We can’t promise interviews, offers or jobs. Hiring decisions belong to employers.</li>
        <li>When a site asks you to sign in or solve a CAPTCHA, Kadamly hands it to you; it never tries to get around them. Follow each site’s own rules.</li>
      </ul>
    ),
  },
  {
    id: 'ai', title: 'AI-written content',
    body: <p>Tailored resumes, interview questions, debriefs and suggestions are written with AI from the facts you give us. They can contain mistakes. Check everything before you use it, and make sure every claim on a resume or application is true.</p>,
  },
  {
    id: 'interviews', title: 'Mock interviews',
    body: <p>Interviews are practice. They need your camera and microphone, and they log integrity events such as leaving the interview window; video and audio are not recorded. Scores and debriefs are guidance, not a hiring decision. An interview can’t be deleted once it has started, because its record includes the integrity log.</p>,
  },
  {
    id: 'courses', title: 'Courses',
    body: <p>Course content is for your own learning. Please don’t copy, resell or republish it. Code you run in a course runs in your browser.</p>,
  },
  {
    id: 'plans', title: 'Plans and payments',
    body: (
      <ul>
        <li>The Free plan costs nothing. Kadamly Pro costs ₹399 a month, paid in advance each month through our payment processor once payments open.</li>
        <li>Pro renews every month until you cancel. Cancelling stops the next renewal, and you keep Pro until the end of the month you’ve paid for.</li>
        <li>Any taxes that apply are shown before you pay. We’ll tell you before a price change takes effect.</li>
        <li>Refunds follow our <a href="/refunds">refunds and cancellation policy</a>.</li>
      </ul>
    ),
  },
  {
    id: 'use', title: 'Fair use',
    body: (
      <ul>
        <li>Don’t misuse Kadamly: no attacks on it, no automated scraping of Kadamly itself, and no attempts to reach other people’s data.</li>
        <li>Don’t use it to send false or misleading applications, or to spam employers.</li>
        <li>Don’t copy, sell or reverse-engineer the service.</li>
      </ul>
    ),
  },
  {
    id: 'content', title: 'Your content and ours',
    body: <p>Your resume, answers and other material stay yours. You let us store and process them only to provide Kadamly to you. The Kadamly name, logo, software and course content are ours.</p>,
  },
  {
    id: 'companies', title: 'Companies',
    body: <p>Screening interviews, hiring, training and custom interview rounds for companies are provided under a separate written agreement, which takes priority over these terms where they differ.</p>,
  },
  {
    id: 'ending', title: 'Suspending or closing an account',
    body: <p>You can stop using Kadamly at any time and ask us to close your account. We may suspend or close an account that breaks these terms, after telling you why, unless the law or someone’s safety requires us to act at once.</p>,
  },
  {
    id: 'liability', title: 'Limits of our responsibility',
    body: <p>Kadamly is provided as it is. As far as the law allows, we aren’t responsible for indirect losses, such as a missed job, and our total responsibility to you is limited to what you paid us in the three months before the claim. Nothing here limits rights you have under Indian consumer law.</p>,
  },
  {
    id: 'law', title: 'Governing law',
    body: <p>These terms are governed by the laws of India. The courts that hear disputes will be named here, with our registered address, before payments open.</p>,
  },
  {
    id: 'changes', title: 'Changes to these terms',
    body: <p>When we change these terms, we’ll update the date at the top and tell you in the app or by email before an important change takes effect.</p>,
  },
]

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      intro={<p>The rules for using Kadamly, written to be read. The short version: you stay in control of what’s submitted, check what AI writes, and use the service fairly.</p>}
      sections={sections}
    />
  )
}
