import { Card } from './ui/card'

/** A summary figure at the top of a screen, on the shadcn Card. */
export function StatCard({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <Card className="p-3 sm:p-4">
      <p className="text-[11px] uppercase tracking-[0.06em] sm:text-[12px] sm:tracking-[0.08em] text-faint">{label}</p>
      <p className="mt-1 text-[22px] font-medium sm:text-[26px] leading-none text-fg">{value}</p>
      {note && <p className="mt-1.5 text-[12px] leading-snug text-muted sm:text-[12.5px]">{note}</p>}
    </Card>
  )
}
