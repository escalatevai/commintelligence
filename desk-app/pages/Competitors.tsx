import { BarChart3, RefreshCw, Users } from 'lucide-react'
import { useState } from 'react'

import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import { ClientSelect, DaysSelect, EmptyNote, ErrorNote, LoadingRows, PageHead } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Competitors: a client's coverage next to its watchlist rivals
   (GET /api/competitors?clientId=&days=). Share of voice counts only the
   client and the rivals, not the whole archive. */

type Board = {
  mentions: number
  sentiment: { Positive: number; Neutral: number; Negative: number }
  tagged: number
  netSentiment: number | null
  share?: number | null
  topSources?: { source: string; n: number }[]
  headlines?: { title: string; url?: string; source?: string; publishedAt?: number }[]
}
type CompData = { client: Board & { name?: string }; days: number; rivals: { name: string } & Board[] }

export function Competitors() {
  const [clientId, setClientId] = useState('')
  const [days, setDays] = useState(30)
  const { data, error, loading, reload } = useLoad<CompData>(clientId ? `/api/competitors?clientId=${clientId}&days=${days}` : null)
  const rivals = data?.rivals ?? []
  const all = data ? [{ name: data.client.name ?? 'Client', ...data.client, isClient: true }, ...rivals.map((r) => ({ ...r, isClient: false }))] : []

  return (
    <section>
      <PageHead title="Competitors" sub="Your client's coverage next to the rivals on its watchlist: mentions, tone and share of voice.">
        <ClientSelect value={clientId} onChange={setClientId} />
        <DaysSelect value={days} onChange={setDays} options={[7, 30, 90]} />
        <Button type="button" variant="outline" onClick={reload} disabled={!clientId}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <ErrorNote message={error} />

      {!clientId && <EmptyNote icon={Users} title="Choose a client." text="Add competitors to the client's watchlist in the full app to compare against them here." />}
      {clientId && loading && !data && <LoadingRows />}

      {data && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
            <StatCard label="Client mentions" value={data.client.mentions} note={`Last ${data.days} days`} />
            <StatCard label="Net sentiment" value={data.client.netSentiment ?? '—'} note="Client tone, -100 to +100" />
            <StatCard label="Rivals" value={rivals.length} note="On the watchlist" />
            <StatCard label="Share of voice" value={data.client.share != null ? `${data.client.share}%` : '—'} note="Client and rivals only" />
          </div>

          {rivals.length === 0 && (
            <EmptyNote icon={Users} title="No rivals on this watchlist." text="Competitor names are stored with the client's watchlist in the full app. Without them there is nothing to compare." />
          )}

          {all.length > 0 && (
            <div className="mt-4">
              <Table>
                <TableHeader>
                  <TableRow className="border-0">
                    <TableHead>Name</TableHead>
                    <TableHead className="text-right">Mentions</TableHead>
                    <TableHead className="text-right">Share</TableHead>
                    <TableHead className="text-right">Net tone</TableHead>
                    <TableHead className="text-right">Positive</TableHead>
                    <TableHead className="text-right">Negative</TableHead>
                    <TableHead>Top sources</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {all.map((r) => (
                    <TableRow key={r.name}>
                      <TableCell className="text-fg">
                        {r.name} {r.isClient && <Badge variant="outline" className="ml-1.5">Client</Badge>}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted">{r.mentions}</TableCell>
                      <TableCell className="text-right tabular-nums text-muted">{r.share != null ? `${r.share}%` : '—'}</TableCell>
                      <TableCell className="text-right tabular-nums text-muted">{r.netSentiment ?? '—'}</TableCell>
                      <TableCell className="text-right tabular-nums text-brand-text">{r.sentiment?.Positive ?? 0}</TableCell>
                      <TableCell className="text-right tabular-nums text-danger">{r.sentiment?.Negative ?? 0}</TableCell>
                      <TableCell className="text-[12.5px] text-muted">{r.topSources?.slice(0, 3).map((s) => s.source).join(', ') || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {rivals.length > 0 && (
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {rivals.map((r) => (
                <Card key={r.name} className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[15.5px] font-medium text-fg">{r.name}</h2>
                    {r.share != null && <Badge variant="outline">{r.share}% share</Badge>}
                  </div>
                  {r.headlines?.length ? (
                    <ul className="mt-3 grid gap-2 border-t border-line pt-3">
                      {r.headlines.slice(0, 3).map((h, i) => (
                        <li key={i}>
                          {h.url ? (
                            <a href={h.url} target="_blank" rel="noreferrer" className="text-[13px] leading-snug text-muted hover:text-fg hover:underline">
                              {h.title}
                            </a>
                          ) : (
                            <span className="text-[13px] leading-snug text-muted">{h.title}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-[12.5px] text-faint">No rival headlines in this period.</p>
                  )}
                </Card>
              ))}
            </div>
          )}
          {rivals.length > 0 && data.client.mentions === 0 && (
            <p className="mt-3 flex items-start gap-2 text-[12.5px] text-muted">
              <BarChart3 className="mt-0.5 size-3.5 shrink-0 text-faint" aria-hidden />
              The client has no stored coverage in this period, so share of voice compares little or nothing.
            </p>
          )}
        </>
      )}
    </section>
  )
}
