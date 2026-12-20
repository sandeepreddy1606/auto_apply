import type { Metadata } from 'next'

import LegalPage from '@/components/landing/LegalPage'
import type { LegalSection } from '@/components/landing/LegalPage'

export const metadata: Metadata = {
  title: 'Refunds and cancellation · Kadamly',
  description: 'How cancelling Kadamly Pro works, when you get a refund, and how long it takes.',
}

const sections: LegalSection[] = [
  {
    id: 'plans', title: 'What you pay for',
    body: <p>The Free plan costs nothing, so there’s nothing to refund. Kadamly Pro costs ₹399 a month and is paid in advance each month. Payments are not open yet; this policy applies from the day they open.</p>,
  },
  {
    id: 'cancel', title: 'Cancelling Pro',
    body: (
      <ul>
        <li>You can cancel at any time from your account.</li>
        <li>Cancelling stops the next renewal. You keep Pro until the end of the month you’ve already paid for, then move to the Free plan.</li>
        <li>Your jobs, resumes, applications, interviews and course progress stay in your account.</li>
      </ul>
    ),
  },
  {
    id: 'refunds', title: 'When you get a refund',
    body: (
      <ul>
        <li><b>Your first Pro payment:</b> if Kadamly isn’t right for you, ask within 7 days of that first payment and we’ll refund it in full.</li>
        <li><b>A charge that shouldn’t have happened:</b> charged twice, charged after you cancelled, or charged when the payment failed on your side. We refund that charge in full.</li>
        <li><b>Part-used months:</b> after the first 7 days, we don’t refund the rest of a month you’ve started, but cancelling means you won’t be charged again.</li>
      </ul>
    ),
  },
  {
    id: 'how', title: 'How refunds are paid',
    body: <p>Refunds go back to the card, UPI account or bank account you paid with. Once we approve a refund it usually reaches you in 5 to 7 working days, depending on your bank.</p>,
  },
  {
    id: 'companies', title: 'Companies',
    body: <p>Payments and refunds for company services follow the written agreement for that service.</p>,
  },
  {
    id: 'contact', title: 'How to ask',
    body: <p>The address for refund requests will be published here before payments open. Include the email on your account and the date of the charge.</p>,
  },
]

export default function RefundsPage() {
  return (
    <LegalPage
      title="Refunds and cancellation"
      intro={<p>Simple rules for Kadamly Pro: cancel any time, keep what you paid for, and get your money back when something went wrong.</p>}
      sections={sections}
    />
  )
}
