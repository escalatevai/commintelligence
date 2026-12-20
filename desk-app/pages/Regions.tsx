import { ArrowUpRight, MapPin, RefreshCw } from 'lucide-react'
import { useState } from 'react'

import { Button } from '../components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import { DaysSelect, EmptyNote, ErrorNote, LoadingRows, PageHead, when } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Regional Map: where stored coverage is located (GET /api/regions?days=).
   The desk lists the states and their tone counts, with the latest story
   in each state. The full map stays in the full app. */

type Region = {
  name: string
  total: number
  tagged: number
  pos: number
  neg: number
  neu: number
  latest?: { title: string; url?: string | null; source?: string | null; publishedAt?: number }[]
}

type RegionData = { days: number; totalArticles: number; matched: number; regions: Region[] }

export function Regions() {
  const [days, setDays] = useState(7)
  const { data, error, loading, reload } = useLoad<RegionData>(`/api/regions?days=${days}`)
  const regions = [...(data?.regions ?? [])].sort((a, b) => b.total - a.total)

  return (
    <section>
      <PageHead title="Regional Map" sub={`Places named in stored coverage in the last ${days} days. The desk shows the states as a ranked list; the full app shows the map.`}>
        <DaysSelect value={days} onChange={setDays} options={[7, 30]} />
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Stories scanned" value={data ? data.totalArticles : '—'} note={`Last ${days} days`} />
        <StatCard label="Located" value={data ? data.matched : '—'} note="Stories with a place" />
        <StatCard label="States" value={data ? regions.length : '—'} note="With at least one story" />
        <StatCard label="Top state" value={regions[0]?.name ?? '—'} note={regions[0] ? `${regions[0].total} stories` : undefined} />
      </div>

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows />}

      {!loading && !error && data && regions.length === 0 && (
        <EmptyNote icon={MapPin} title="No located coverage in this period." text="No stored story named a Malaysian state in this window. Try 30 days." />
      )}

      {regions.length > 0 && (
        <div className="mt-4">
          <Table>
            <TableHeader>
              <TableRow className="border-0">
                <TableHead>State</TableHead>
                <TableHead className="text-right">Stories</TableHead>
                <TableHead className="text-right">Positive</TableHead>
                <TableHead className="text-right">Neutral</TableHead>
                <TableHead className="text-right">Negative</TableHead>
                <TableHead>Latest story</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {regions.map((r) => {
                const l = r.latest?.[0]
                return (
                  <TableRow key={r.name}>
                    <TableCell className="text-fg">{r.name}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted">{r.total}</TableCell>
                    <TableCell className="text-right tabular-nums text-brand-text">{r.pos}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted">{r.neu}</TableCell>
                    <TableCell className="text-right tabular-nums text-danger">{r.neg}</TableCell>
                    <TableCell className="max-w-[380px]">
                      {l ? (
                        <a href={l.url ?? '#'} target="_blank" rel="noreferrer" className="group inline-flex items-start gap-1 text-[13px] text-muted hover:text-fg">
                          <span className="line-clamp-2">{l.title}</span>
                          <ArrowUpRight className="mt-0.5 size-3 shrink-0 text-faint group-hover:text-brand-text" aria-hidden />
                        </a>
                      ) : (
                        <span className="text-faint">—</span>
                      )}
                      {l?.publishedAt && <p className="mt-0.5 text-[11.5px] text-faint">{when(l.publishedAt)}</p>}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  )
}
