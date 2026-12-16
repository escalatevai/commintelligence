import { ArrowUpRight, BellRing, RefreshCw } from 'lucide-react'

import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { EmptyNote, ErrorNote, LoadingRows, PageHead, when } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Today: what needs attention now (GET /api/attention) and the week in
   numbers (GET /api/overview). Both are read from stored coverage. */

type AttentionItem = {
  kind: string
  priority: number
  title: string
  detail?: string
  url?: string | null
  action?: string
  meta?: Record<string, unknown>
}

type Overview = {
  generatedAt?: number
  collectingSince?: number
  articles24h?: number
  articlesPrev24h?: number
  sentimentMix?: Record<string, number>
  sentimentComparison?: { current?: { tagged?: number; negative?: number }; previous?: { tagged?: number; negative?: number } }
  trend?: { day: string; n: number; pos?: number; neg?: number }[]
}

const KIND_LABEL: Record<string, string> = {
  risk: 'Risk',
  spike: 'Spike',
  followup: 'Follow-up',
  approval: 'Approval',
  task: 'Task',
}

export function Today() {
  const attention = useLoad<{ generatedAt: number; count: number; items: AttentionItem[] }>('/api/attention')
  const overview = useLoad<Overview>('/api/overview')
  const items = attention.data?.items ?? []
  const o = overview.data
  const cur = o?.sentimentComparison?.current
  const prev = o?.sentimentComparison?.previous
  const negNow = cur?.tagged ? Math.round(((cur.negative ?? 0) / cur.tagged) * 100) : null
  const negBefore = prev?.tagged ? Math.round(((prev.negative ?? 0) / prev.tagged) * 100) : null
  const change = o?.articles24h && o.articlesPrev24h ? Math.round(((o.articles24h - o.articlesPrev24h) / o.articlesPrev24h) * 100) : null
  const peak = Math.max(1, ...(o?.trend ?? []).map((t) => t.n))

  const refresh = () => {
    attention.reload()
    overview.reload()
  }

  return (
    <section>
      <PageHead title="Today" sub="What needs attention now, and how your coverage moved in the last 24 hours.">
        <Button type="button" variant="outline" onClick={refresh}>
          <RefreshCw className={attention.loading || overview.loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <ErrorNote message={attention.error || overview.error} />

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Stories · 24h" value={o?.articles24h ?? '—'} note={change === null ? 'Stored news coverage' : `${change >= 0 ? '+' : ''}${change}% on the day before`} />
        <StatCard label="Negative share" value={negNow === null ? '—' : `${negNow}%`} note={negBefore === null ? 'Tagged stories' : `Was ${negBefore}% the day before`} />
        <StatCard label="Open alerts" value={attention.data ? attention.data.count : '—'} note="Items for review" />
        <StatCard label="Last updated" value={o?.generatedAt ? when(o.generatedAt).split(',')[0] : '—'} note={o?.generatedAt ? when(o.generatedAt) : 'Overview'} />
      </div>

      {attention.loading && !attention.data && <LoadingRows />}

      {!attention.loading && !attention.error && items.length === 0 && (
        <EmptyNote icon={BellRing} title="Nothing needs attention." text="No risk flags, spikes or approvals are waiting. New items appear here as the news is collected." />
      )}

      {items.length > 0 && (
        <div className="mt-5 grid gap-2">
          {items.map((it, i) => (
            <Card key={`${it.kind}-${i}`} className="flex flex-wrap items-start gap-3 p-4 transition-colors hover:border-line-strong">
              <Badge variant={it.kind === 'risk' || it.kind === 'spike' ? 'negative' : 'outline'}>{KIND_LABEL[it.kind] ?? it.kind}</Badge>
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] leading-snug text-fg">{it.title}</p>
                {it.detail && <p className="mt-1 text-[12.5px] text-muted">{it.detail}</p>}
              </div>
              {it.url ? (
                <a href={it.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 shrink-0 items-center gap-1 text-[13px] text-brand-text hover:underline sm:min-h-0">
                  {it.action ?? 'Open story'}
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </a>
              ) : (
                it.action && <span className="shrink-0 text-[13px] text-muted">{it.action}</span>
              )}
            </Card>
          ))}
        </div>
      )}

      {o?.trend && o.trend.length > 0 && (
        <Card className="mt-5 p-4">
          <h2 className="text-[15px] font-medium text-fg">Stories per day</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">Last {o.trend.length} days of stored coverage.</p>
          <div className="mt-4 flex h-[120px] items-end gap-1.5">
            {o.trend.map((t) => (
              <div key={t.day} className="group flex min-w-0 flex-1 flex-col items-center gap-1.5" title={`${t.day}: ${t.n} stories`}>
                <div className="w-full rounded-t-[4px] bg-brand/35 transition-colors group-hover:bg-brand" style={{ height: `${Math.max(3, Math.round((t.n / peak) * 96))}px` }} />
                <span className="hidden text-[10.5px] text-faint sm:block">{t.day.slice(8)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </section>
  )
}
