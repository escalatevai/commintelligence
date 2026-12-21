import { RefreshCw, ShieldAlert } from 'lucide-react'
import { useState } from 'react'

import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import { DaysSelect, EmptyNote, ErrorNote, LoadingRows, PageHead, when } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Risk summary: stored stories and social posts that the classifier marked
   as harmful or risky (GET /api/risk?days=). The counts are estimates from
   the classifier, not a legal finding. */

type RiskItem = {
  kind: string
  id: string
  text?: string
  title?: string
  source?: string | null
  url?: string | null
  publishedAt?: number
  risk?: string | null
  riskConf?: number | null
  sentiment?: string | null
}

type RiskData = {
  days: number
  minConf: number
  counts: Record<string, Record<string, number>>
  totals: Record<string, number>
  items: RiskItem[]
}

const LABELS: Record<string, string> = {
  hate_racial: 'Hate speech (race)',
  impersonation: 'Impersonation',
  scam: 'Scam',
  other_harmful: 'Other harmful',
}

export function Risk() {
  const [days, setDays] = useState(30)
  const { data, error, loading, reload } = useLoad<RiskData>(`/api/risk?days=${days}`)
  const totals = Object.entries(data?.totals ?? {}).sort((a, b) => b[1] - a[1])
  const sum = totals.reduce((n, [, v]) => n + v, 0)
  const items = data?.items ?? []
  const channels = Object.entries(data?.counts ?? {})

  return (
    <section>
      <PageHead title="Risk summary" sub={`Harmful-content flags from stored coverage in the last ${days} days, with a classifier confidence of at least ${data?.minConf ?? 60}%.`}>
        <DaysSelect value={days} onChange={setDays} />
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard label="All flags" value={data ? sum : '—'} note={`Last ${days} days`} />
        {totals.slice(0, 3).map(([k, v]) => (
          <StatCard key={k} label={LABELS[k] ?? k} value={v} note={sum ? `${Math.round((v / sum) * 100)}% of flags` : undefined} />
        ))}
      </div>

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows />}

      {!loading && !error && data && items.length === 0 && (
        <EmptyNote icon={ShieldAlert} title="No risk flags in this period." text="The classifier found no story or post above the confidence level. Widen the period to see more." />
      )}

      {channels.length > 0 && sum > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {channels.map(([ch, map]) => {
            const n = Object.values(map).reduce((a, b) => a + b, 0)
            return (
              <Badge key={ch} variant="outline">
                {ch} · {n}
              </Badge>
            )
          })}
        </div>
      )}

      {items.length > 0 && (
        <div className="mt-4">
          <Table>
            <TableHeader>
              <TableRow className="border-0">
                <TableHead>Flagged item</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead>Published</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.slice(0, 80).map((it) => {
                const label = it.title ?? it.text ?? 'Untitled item'
                return (
                  <TableRow key={`${it.kind}-${it.id}`}>
                    <TableCell className="max-w-[460px]">
                      {it.url ? (
                        <a href={it.url} target="_blank" rel="noreferrer" className="line-clamp-2 text-fg hover:text-brand-text hover:underline">
                          {label}
                        </a>
                      ) : (
                        <span className="line-clamp-2 text-fg">{label}</span>
                      )}
                      {it.source && <p className="mt-0.5 text-[12px] text-faint">{it.source}</p>}
                    </TableCell>
                    <TableCell>
                      <Badge variant="negative">{LABELS[it.risk ?? ''] ?? it.risk ?? 'Flag'}</Badge>
                    </TableCell>
                    <TableCell className="text-muted">{it.kind}</TableCell>
                    <TableCell className="tabular-nums text-muted">{it.riskConf != null ? `${it.riskConf}%` : '—'}</TableCell>
                    <TableCell className="text-muted">{when(it.publishedAt)}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <p className="mt-2 text-[12.5px] text-faint">Showing {Math.min(items.length, 80)} of {items.length} items. Counts and flags are AI estimates; review the source before acting.</p>
        </div>
      )}
    </section>
  )
}
