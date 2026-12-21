import type { ReactNode } from 'react'

import { useLoad } from '../lib/useLoad'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-[26px] font-normal tracking-[-0.01em] text-fg">{title}</h1>
        {sub && <p className="mt-1 max-w-[720px] text-[14px] leading-relaxed text-muted">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function ErrorNote({ message }: { message: string }) {
  if (!message) return null
  return (
    <p role="alert" className="mt-5 rounded-control border border-transparent bg-danger-soft px-4 py-3 text-[14px] text-danger">
      {message}
    </p>
  )
}

export function EmptyNote({ icon: Icon, title, text }: { icon?: React.ComponentType<{ className?: string }>; title: string; text?: string }) {
  return (
    <div className="mt-5 rounded-card border border-line bg-surface p-10 text-center shadow-card">
      {Icon && <Icon className="mx-auto size-6 text-faint" aria-hidden />}
      <p className="mt-2 text-[15px] text-fg">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-[560px] text-[13.5px] leading-relaxed text-muted">{text}</p>}
    </div>
  )
}

export function LoadingRows({ count = 3 }: { count?: number }) {
  return (
    <div className="mt-5 grid gap-2" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-[56px] animate-pulse rounded-card border border-line bg-surface/60" />
      ))}
    </div>
  )
}

export type ClientLite = { id: string; name: string; industry?: string }

/** Loads the client list and shows a picker. Use value "all" when the screen can cover every client. */
export function ClientSelect({
  value,
  onChange,
  allowAll = false,
  allLabel = 'All clients',
}: {
  value: string
  onChange: (id: string) => void
  allowAll?: boolean
  allLabel?: string
}) {
  const { data } = useLoad<{ clients: ClientLite[] }>('/api/clients')
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[220px]" aria-label="Client">
        <SelectValue placeholder="Choose a client" />
      </SelectTrigger>
      <SelectContent>
        {allowAll && <SelectItem value="all">{allLabel}</SelectItem>}
        {(data?.clients ?? []).map((c) => (
          <SelectItem key={c.id} value={c.id}>
            {c.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** A small period picker. */
export function DaysSelect({ value, onChange, options = [7, 30] }: { value: number; onChange: (days: number) => void; options?: number[] }) {
  return (
    <Select value={String(value)} onValueChange={(v) => onChange(Number(v))}>
      <SelectTrigger className="w-[130px]" aria-label="Period">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((d) => (
          <SelectItem key={d} value={String(d)}>
            Last {d} days
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export const when = (ts: number | null | undefined) =>
  ts
    ? new Date(ts * 1000).toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '—'

export const day = (ts: number | null | undefined) =>
  ts ? new Date(ts * 1000).toLocaleDateString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'short', year: 'numeric' }) : '—'

export const toneVariant = (s: string | null | undefined): 'positive' | 'negative' | 'default' =>
  s === 'Positive' ? 'positive' : s === 'Negative' ? 'negative' : 'default'

