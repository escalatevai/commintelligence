import { cx } from '../lib/cx'

/* Sentiment display, shared by the desk pages and the landing mocks. */

export const sentimentColour = (v: number) => (v > 0.15 ? '#1fdc8a' : v < -0.15 ? '#ff7a7a' : '#f4bd5a')

/** -1..1 to a signed whole number, for tables. */
export const signed = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`

/** A small sentiment figure for tables and lists. */
export function SentimentPill({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2 text-[14.5px] font-medium tabular-nums text-fg', className)}>
      <span aria-hidden className="round size-2 rounded-full" style={{ background: sentimentColour(value) }} />
      {signed(value)}
      <span className="sr-only">net sentiment, from minus 100 to 100</span>
    </span>
  )
}

/** The fused figure with its 95% credible interval drawn on a −100..100 scale. */
export function FusionScale({ mean, low, high, className }: { mean: number; low: number; high: number; className?: string }) {
  const at = (v: number) => `${((v + 1) / 2) * 100}%`
  return (
    <div className={className}>
      <div className="relative h-2.5 rounded-full bg-[linear-gradient(90deg,#ff7a7a33,#f4bd5a33_50%,#1fdc8a33)]">
        <span
          aria-hidden
          className="absolute inset-y-0 rounded-full bg-white/20"
          style={{ left: at(low), right: `calc(100% - ${at(high)})` }}
        />
        <span
          aria-hidden
          className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-bg"
          style={{ left: at(mean), background: sentimentColour(mean) }}
        />
      </div>
      <div className="mt-1.5 flex justify-between text-[12px] text-faint tabular-nums">
        <span>−100</span>
        <span>0</span>
        <span>+100</span>
      </div>
    </div>
  )
}

/** A labelled horizontal bar, 0..100. */
export function Meter({ label, value, detail, className }: { label: string; value: number; detail?: string; className?: string }) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[14px]">
        <span className="min-w-0 truncate text-muted">{label}</span>
        <span className="shrink-0 font-medium text-fg tabular-nums">{detail ?? value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/7" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: `linear-gradient(90deg, ${sentimentColour((value - 50) / 50)}99, ${sentimentColour((value - 50) / 50)})` }} />
      </div>
    </div>
  )
}

/** A channel breakdown row: mean on the signed scale, with the item count. */
export function ChannelRow({ label, mean, n }: { label: string; mean: number; n: number }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-3">
      <div>
        <div className="flex items-baseline justify-between text-[13.5px]">
          <span className="text-muted">{label}</span>
          <span className="tabular-nums text-fg">{signed(mean)}</span>
        </div>
        <div className="relative mt-1.5 h-1.5 rounded-full bg-white/7">
          <span className="absolute inset-y-0 left-1/2 w-px bg-white/15" aria-hidden />
          <span
            aria-hidden
            className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ left: `${((mean + 1) / 2) * 100}%`, background: sentimentColour(mean) }}
          />
        </div>
      </div>
      <span className="text-[12.5px] text-faint tabular-nums">{n} {n === 1 ? 'item' : 'items'}</span>
    </div>
  )
}
