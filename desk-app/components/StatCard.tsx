import { Card } from './ui/card'

/** A summary figure at the top of a screen, on the shadcn Card. */
export function StatCard({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <Card className="p-4">
      <p className="text-[12px] uppercase tracking-[0.08em] text-faint">{label}</p>
      <p className="mt-1 text-[26px] font-medium leading-none text-fg">{value}</p>
      {note && <p className="mt-1.5 text-[12.5px] text-muted">{note}</p>}
    </Card>
  )
}
