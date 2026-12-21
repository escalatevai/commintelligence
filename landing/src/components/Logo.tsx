import { brand } from '../content'
import { cx } from '../lib/cx'

// The PRVAIL mark: a green arc and a blue peak. The same mark is used on the
// landing page, the sign-in card and the app header.
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 46 28" aria-hidden className={cx('h-7 w-auto shrink-0', className)} fill="none">
      <path d="M22 5A10 10 0 1 0 22 23" stroke="var(--color-logo-a)" strokeWidth="3.6" strokeLinecap="round" />
      <path
        d="M19 23 28.5 4.5 38 23"
        stroke="var(--color-logo-b)"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <a
      href="#"
      className={cx(
        'inline-flex items-center gap-2.5 text-[22px] font-semibold leading-none tracking-[-0.02em] text-fg',
        className,
      )}
      aria-label="PRVAIL home"
    >
      <LogoMark />
      <span aria-hidden>
        PRV<span className="text-[0.92em]" style={{ color: 'var(--color-logo-b)' }}>Ai</span>L
      </span>
      <span className="sr-only">{brand.tagline}</span>
    </a>
  )
}
