import type { Metadata } from 'next'

import LegalPage from '@/components/landing/LegalPage'
import type { LegalSection } from '@/components/landing/LegalPage'

export const metadata: Metadata = {
  title: 'Privacy policy · Kadamly',
  description: 'What Kadamly collects, why, who it is shared with, how long it is kept, and your rights.',
}

const sections: LegalSection[] = [
  {
    id: 'who', title: 'Who we are',
    body: <p>Kadamly (“we”, “us”) runs the Kadamly website and app. This policy covers everyone who visits the site, creates an account, or writes to us from the “For companies” form. Our registered business name, address and contact details will be published here before payments open.</p>,
  },
  {
    id: 'collect', title: 'What we collect',
    body: (
      <>
        <p>Only what the product needs to do its job for you:</p>
        <ul>
          <li><b>Your account:</b> your name and email. Your password and recovery code are stored only as one-way hashes, never as the text you typed.</li>
          <li><b>Your career material:</b> the resume you upload or paste, your profile details, job preferences, the companies you follow, the answers you save for application forms, and your applications and their status.</li>
          <li><b>Your interviews:</b> what you say and type during a mock interview, the transcript, scores and debrief, and integrity events, such as leaving the interview window or your face not being visible. Interviews need your camera and microphone, but we do not record or keep video or audio.</li>
          <li><b>Your courses:</b> which steps you’ve finished, quiz results and whether your solutions passed their tests. The code you run in a course runs in your browser; we keep the result, not the code.</li>
          <li><b>Company enquiries:</b> the name, work email, company, role, team size and message you send, with the IP address it came from.</li>
          <li><b>Sign-in and security:</b> your sign-in sessions, with the browser and IP address each one came from, so you can see and end them in Settings, and so we can block repeated wrong passwords.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'use', title: 'How we use it',
    body: (
      <ul>
        <li>To find jobs on the career pages you choose and score them against your roles, skills, experience and locations.</li>
        <li>To fit your resume to a job and fill application forms for you to review and submit.</li>
        <li>To run mock interviews and write your debriefs, and to track your course progress.</li>
        <li>To keep your account secure, and to send account emails such as password reset codes.</li>
        <li>To reply to companies that write to us.</li>
      </ul>
    ),
  },
  {
    id: 'ai', title: 'AI processing',
    body: <p>To tailor resumes, read your uploaded resume and run interviews, the text involved (for example your resume, the job description and your answers) is sent to an AI model provider that processes it on our behalf to produce the result. We do not sell your information, and we do not use it for advertising.</p>,
  },
  {
    id: 'share', title: 'When information leaves Kadamly',
    body: (
      <ul>
        <li><b>Employers, only when you submit:</b> when you approve and submit an application, the information on that form goes to that company’s careers site. Nothing is submitted without your approval.</li>
        <li><b>Service providers:</b> hosting, the AI model provider, email delivery, and, once payments open, our payment processor. Card and bank details go to the payment processor, not to us.</li>
        <li><b>The law:</b> when we are legally required to.</li>
      </ul>
    ),
  },
  {
    id: 'cookies', title: 'Cookies and browser storage',
    body: <p>We use one cookie, to keep you signed in. Your browser also stores a few preferences for you, such as the theme, your course notes and the filters you last used. There are no advertising or tracking cookies, and no third-party analytics.</p>,
  },
  {
    id: 'keep', title: 'How long we keep it',
    body: (
      <ul>
        <li>Your account data, for as long as your account is open.</li>
        <li>Sign-in sessions end after 12 hours without use, or 30 days if you chose “Keep me signed in”. Password reset codes expire after 15 minutes.</li>
        <li>Interview records stay with your account and can’t be deleted on their own, because they hold the interview’s integrity log.</li>
        <li>When you close your account, we delete your data within 30 days, except anything the law requires us to keep.</li>
      </ul>
    ),
  },
  {
    id: 'rights', title: 'Your rights',
    body: (
      <>
        <p>Under India’s Digital Personal Data Protection Act, 2023, you can ask to see the personal data we hold about you, have it corrected or erased, nominate someone to act for you, and raise a grievance.</p>
        <p>Much of this you can do yourself in Settings: your profile, resumes, job preferences, saved answers, email, password and signed-in devices. Closing your account isn’t in Settings yet; until it is, ask us and we’ll do it.</p>
      </>
    ),
  },
  {
    id: 'security', title: 'Security',
    body: <p>Passwords are hashed with scrypt, session tokens are stored only as hashes, the sign-in cookie can’t be read by page scripts, and repeated wrong passwords lock sign-in for a while. No system is perfectly secure, so we’ll tell you promptly if your data is ever affected by a breach.</p>,
  },
  {
    id: 'children', title: 'Children',
    body: <p>Kadamly is meant for people aged 18 and over. Anyone younger may use it only with the consent of a parent or guardian.</p>,
  },
  {
    id: 'changes', title: 'Changes to this policy',
    body: <p>When we change this policy, we’ll update the date at the top, and tell you in the app or by email before a change that affects how your data is used.</p>,
  },
  {
    id: 'contact', title: 'Contact and grievances',
    body: <p>Our contact address and grievance officer will be named here before payments open. Companies can already reach us through the “For companies” form on the home page.</p>,
  },
]

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro={<p>Your resume, applications and interviews are yours. This page says plainly what Kadamly keeps, why, who else sees it, and what you can do about it.</p>}
      sections={sections}
    />
  )
}
