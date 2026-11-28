/** The mark: three woven triangles, the start of a temple border. Takes the text colour. */
export default function BrandMark({ className = 'brand-mark' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 10" aria-hidden="true">
      <path d="M0 10 L4 2 L8 10 Z M8 10 L12 0 L16 10 Z M16 10 L20 2 L24 10 Z" fill="currentColor" />
    </svg>
  )
}
