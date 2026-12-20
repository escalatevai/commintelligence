import { RefreshCw, TrendingUp } from 'lucide-react'
import { useState } from 'react'

import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { EmptyNote, ErrorNote, LoadingRows, PageHead, toneVariant, when } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Campaign Performance: how coverage of the campaign's client moved during
   the campaign, against the equal period before (GET /api/campaign-performance?id=).
   It measures earned media from the archive, not ad platform analytics. */

type Campaign = { id: string; name: string; status: string; clientName?: string | null }
type Perf = {
  campaign: { id: string; name: string; status: string }
  client: { id: string; name: string }
  from: string
  to: string
  mentions: number
  before: number
  sentiment: Record<string, number>
  netSentiment: number | null
  beforeNet: number | null
  delta?: { mentions?: number | null; netSentiment?: number | null }
  topSources?: { source: string; n: number }[]
  shareOfVoice?: number | null
  latest?: { title: string; url?: string | null; source?: string | null; publishedAt?: number; sentiment?: string | null }[]
  truncated?: boolean
  plan?: { total: number; byStatus?: Record<string, number>; byChannel?: Record<string, number> }
}

export function CampaignPerf() {
  const campaigns = useLoad<{ campaigns: Campaign[] }>('/api/campaigns')
  const [id, setId] = useState('')
  const perf = useLoad<Perf>(id ? `/api/campaign-performance?id=${id}` : null)
  const list = campaigns.data?.campaigns ?? []
  const p = perf.data
  const change = p && p.before ? Math.round(((p.mentions - p.before) / p.before) * 100) : null
  const netChange = p && p.netSentiment !== null && p.beforeNet !== null ? p.netSentiment - p.beforeNet : null

  return (
    <section>
      <PageHead title="Campaign Performance" sub="How earned coverage of the campaign's client moved during the campaign, compared with the equal period before it. This is not ad or web analytics.">
        <Select value={id} onValueChange={setId}>
          <SelectTrigger className="w-[240px]" aria-label="Campaign">
            <SelectValue placeholder="Choose a campaign" />
          </SelectTrigger>
          <SelectContent>
            {list.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="button" variant="outline" onClick={perf.reload} disabled={!id}>
          <RefreshCw className={perf.loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <ErrorNote message={campaigns.error} />
      {!id && <EmptyNote icon={TrendingUp} title="Choose a campaign." text="The campaign needs a client link and a start date to measure. Set both on the Campaigns screen or in the full app." />}
      {id && perf.loading && !p && <LoadingRows />}
      <ErrorNote message={perf.error} />

      {p && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
            <StatCard label="Mentions" value={p.mentions} note={change === null ? 'During the campaign' : `${change >= 0 ? '+' : ''}${change}% vs before (${p.before})`} />
            <StatCard label="Net sentiment" value={p.netSentiment ?? '—'} note={netChange === null ? 'Client coverage during the campaign' : `${netChange >= 0 ? '+' : ''}${netChange} points vs before`} />
            <StatCard label="Share of voice" value={p.shareOfVoice != null ? `${p.shareOfVoice}%` : '—'} note="Client against its watchlist rivals" />
            <StatCard label="Planned content" value={p.plan?.total ?? 0} note={`${p.campaign.name} · ${p.from} to ${p.to}`} />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
            <Badge variant="outline">{p.client.name}</Badge>
            <span>
              Period: {p.from} to {p.to}. Before: the equal period just before it.
            </span>
          </div>

          {p.plan && p.plan.total > 0 && (
            <Card className="mt-4 p-4">
              <h2 className="text-[15px] font-medium text-fg">Content plan for this campaign</h2>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
                {Object.entries(p.plan.byStatus ?? {}).map(([k, v]) => (
                  <span key={k}>
                    {k}: <span className="text-fg">{v}</span>
                  </span>
                ))}
                {Object.entries(p.plan.byChannel ?? {}).map(([k, v]) => (
                  <span key={k}>
                    {k}: <span className="text-fg">{v}</span>
                  </span>
                ))}
              </div>
            </Card>
          )}

          {p.topSources && p.topSources.length > 0 && (
            <Card className="mt-4 p-4">
              <h2 className="text-[15px] font-medium text-fg">Top sources during the campaign</h2>
              <ul className="mt-2 grid gap-1.5 text-[13.5px]">
                {p.topSources.slice(0, 8).map((s) => (
                  <li key={s.source} className="flex justify-between gap-3 border-t border-line pt-1.5 first:border-0 first:pt-0">
                    <span className="text-muted">{s.source}</span>
                    <span className="tabular-nums text-fg">{s.n}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {p.latest && p.latest.length > 0 && (
            <Card className="mt-4 p-4">
              <h2 className="text-[15px] font-medium text-fg">Latest coverage during the campaign</h2>
              <ul className="mt-3 grid gap-3">
                {p.latest.map((it, i) => (
                  <li key={i} className="border-t border-line pt-3 first:border-0 first:pt-0">
                    {it.url ? (
                      <a href={it.url} target="_blank" rel="noreferrer" className="text-[14px] leading-snug text-fg hover:text-brand-text hover:underline">
                        {it.title}
                      </a>
                    ) : (
                      <p className="text-[14px] leading-snug text-fg">{it.title}</p>
                    )}
                    <p className="mt-1 flex items-center gap-2 text-[12px] text-muted">
                      {[it.source, when(it.publishedAt)].filter(Boolean).join(' · ')}
                      {it.sentiment && <Badge variant={toneVariant(it.sentiment)}>{it.sentiment}</Badge>}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {p.plan?.total === 0 && p.mentions === 0 && <p className="mt-3 text-[12.5px] text-faint">No earned coverage and no planned content for this campaign in its window yet.</p>}
        </>
      )}
    </section>
  )
}
