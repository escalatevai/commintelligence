import { Layers, RefreshCw } from 'lucide-react'

import { Button } from '../components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import { EmptyNote, ErrorNote, LoadingRows, PageHead } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Sector Analysis: how stored coverage divides across sectors
   (GET /api/sectors), with the change against the period before. */

type Sector = { sector: string; pos: number; neu: number; neg: number; n: number; prevN: number }
type SectorData = { hasPrior: boolean; sectors: Sector[] }

export function Sectors() {
  const { data, error, loading, reload } = useLoad<SectorData>('/api/sectors')
  const sectors = [...(data?.sectors ?? [])].sort((a, b) => b.n - a.n)
  const total = sectors.reduce((n, s) => n + s.n, 0)
  const prev = sectors.reduce((n, s) => n + s.prevN, 0)
  const delta = prev ? Math.round(((total - prev) / prev) * 100) : null
  const top = sectors[0]

  return (
    <section>
      <PageHead title="Sector Analysis" sub="How stored coverage divides across sectors, with the tone of each sector and the change against the period before.">
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Stories" value={data ? total : '—'} note="Across all sectors" />
        <StatCard label="Sectors" value={data ? sectors.length : '—'} note="With at least one story" />
        <StatCard label="Change" value={delta === null ? '—' : `${delta >= 0 ? '+' : ''}${delta}%`} note="Against the period before" />
        <StatCard label="Largest sector" value={top?.sector ?? '—'} note={top && total ? `${Math.round((top.n / total) * 100)}% of stories` : undefined} />
      </div>

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows />}

      {!loading && !error && data && sectors.length === 0 && (
        <EmptyNote icon={Layers} title="No sector data yet." text="Stories are tagged by sector as they are collected. Check again after the next pull." />
      )}

      {sectors.length > 0 && (
        <div className="mt-4">
          <Table>
            <TableHeader>
              <TableRow className="border-0">
                <TableHead>Sector</TableHead>
                <TableHead className="text-right">Stories</TableHead>
                <TableHead className="text-right">Share</TableHead>
                <TableHead className="text-right">Positive</TableHead>
                <TableHead className="text-right">Neutral</TableHead>
                <TableHead className="text-right">Negative</TableHead>
                <TableHead className="text-right">Change</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sectors.map((s) => {
                const d = s.prevN ? Math.round(((s.n - s.prevN) / s.prevN) * 100) : null
                return (
                  <TableRow key={s.sector}>
                    <TableCell className="text-fg">{s.sector || 'Other'}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted">{s.n}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted">{total ? `${Math.round((s.n / total) * 100)}%` : '—'}</TableCell>
                    <TableCell className="text-right tabular-nums text-brand-text">{s.pos}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted">{s.neu}</TableCell>
                    <TableCell className="text-right tabular-nums text-danger">{s.neg}</TableCell>
                    <TableCell className={`text-right tabular-nums ${d === null ? 'text-faint' : d >= 0 ? 'text-brand-text' : 'text-danger'}`}>{d === null ? '—' : `${d >= 0 ? '+' : ''}${d}%`}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          {!data?.hasPrior && <p className="mt-2 text-[12.5px] text-faint">No earlier period to compare with yet, so change is blank.</p>}
        </div>
      )}
    </section>
  )
}
