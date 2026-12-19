/**
 * The Kadamly mark: a staircase with you at the top. Every lesson, application
 * and interview is one step closer to the offer. The tile takes the brand
 * colour (indigo in light, blue in dark); the stairs are white.
 */
export default function BrandMark({ className = 'brand-mark' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" style={{ fill: 'var(--brand)' }} />
      <path d="M13 47 H24 V38 H35 V29 H46" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="46.5" cy="18.5" r="5" fill="#fff" />
    </svg>
  )
}

/** The product name as people see it. The wordmark itself is set in lower case. */
export const APP_NAME = 'Kadamly'
export const TAGLINE = 'Step by step to the offer.'
