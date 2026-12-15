import { RefreshCw, ShieldAlert } from 'lucide-react'
import { useState } from 'react'

import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { ClientSelect, EmptyNote, ErrorNote, LoadingRows, PageHead, toneVariant, when } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Reputation Monitor: a client's coverage with risk flags over one or two
   years (GET /api/reputation?clientId=&years=). */

type RepItem = {
  kind: string
  id: string
  title: string
  url?: string | null
  source?: string | null
  publishedAt?: number
  sentiment?: string | null
  sector?: string | null
  reviewed?: boolean
  risk?: string | null
  riskConf?: number | null
}

type RepData = {
  client: { id: string; name: string }
  minConf: number
  years: number
  total: number
  truncated: boolean
  items: RepItem[]
}

const RISK: Record<string, string> = { hate_racial: 'Hate speech (race)', impersonation: 'Impersonation', scam: 'Scam', other_harmful: 'Other harmful' }

export function Reputation() {
  const [clientId, setClientId] = useState('')
  const [years, setYears] = useState(1)
  const { data, error, loading, reload } = useLoad<RepData>(clientId ? `/api/reputation?clientId=${clientId}&years=${years}` : null)
  const items = data?.items ?? []
  const flagged = items.filter((i) => i.risk)
  const negative = items.filter((i) => i.sentiment === 'Negative').length

  return (
    <section>
      <PageHead title="Reputation Monitor" sub="A client's stored coverage over time, with the classifier's risk flags. Use it to see what tone has followed the client and where.">
        <ClientSelect value={clientId} onChange={setClientId} />
        <Select value={String(years)} onValueChange={(v) => setYears(Number(v))}>
          <SelectTrigger className="w-[110px]" aria-label="Period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">1 year</SelectItem>
            <SelectItem value="2">2 years</SelectItem>
          </SelectContent>
        </Select>
        <Button type="button" variant="outline" onClick={reload} disabled={!clientId}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <ErrorNote message={error} />

      {!clientId && <EmptyNote icon={ShieldAlert} title="Choose a client." text="Pick a client to see its coverage and risk flags over the last year or two." />}
      {clientId && loading && !data && <LoadingRows />}

      {data && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
            <StatCard label="Stories" value={data.total} note={data.truncated ? 'Newest set (list capped)' : `${data.years} ${data.years === 1 ? 'year' : 'years'}`} />
            <StatCard label="Risk flags" value={flagged.length} note={`Confidence ${data.minConf}% or more`} />
            <StatCard label="Negative" value={negative} note="Tone tagged by the classifier" />
            <StatCard label="Reviewed" value={items.filter((i) => i.reviewed).length} note="Flags checked by a person" />
          </div>

          {items.length === 0 && <EmptyNote icon={ShieldAlert} title={`No stored coverage of ${data.client.name} in this period.`} text="Add watchlist terms or widen the period to see items." />}

          {items.length > 0 && (
            <div className="mt-4 grid gap-2">
              {items.slice(0, 80).map((it) => (
                <Card key={`${it.kind}-${it.id}`} className="flex flex-wrap items-start gap-3 p-4 transition-colors hover:border-line-strong">
                  <div className="min-w-0 flex-1">
                    {it.url ? (
                      <a href={it.url} target="_blank" rel="noreferrer" className="text-[14.5px] leading-snug text-fg hover:text-brand-text hover:underline">
                        {it.title}
                      </a>
                    ) : (
                      <p className="text-[14.5px] leading-snug text-fg">{it.title}</p>
                    )}
                    <p className="mt-1 text-[12.5px] text-muted">{[it.source, when(it.publishedAt), it.sector].filter(Boolean).join(' · ')}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {it.risk && <Badge variant="negative">{RISK[it.risk] ?? it.risk}{it.riskConf != null ? ` · ${it.riskConf}%` : ''}</Badge>}
                    {it.sentiment && <Badge variant={toneVariant(it.sentiment)}>{it.sentiment}</Badge>}
                    {it.reviewed && <Badge variant="outline">Reviewed</Badge>}
                  </div>
                </Card>
              ))}
            </div>
          )}
          {data.truncated && <p className="mt-2 text-[12.5px] text-faint">The API returns the newest set of items for this period; the list is capped.</p>}
        </>
      )}
    </section>
  )
}
