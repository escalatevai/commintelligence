import { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, RefreshCw, Rss } from 'lucide-react'

import { ApiError, get } from '../lib/api'
import { StatCard } from '../components/StatCard'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'

/* Feeds: which news sources are feeding the desk, and whether they are still
   publishing into it.

   The feed list itself is platform-wide and operator-only (/api/feeds needs the
   site administrator), so the desk does not edit it. It reads what the sources
   have actually delivered: GET /api/report for the 30 day counts and
   GET /api/feed for the newest stories and the last collection time. */

type FeedItem = { id: string; title: string; source: string | null; publishedAt: number }
type FeedResponse = { items: FeedItem[]; lastPull: number | null; total: number; hiddenRoutine: number; hiddenDuplicates: number }
type Tally = { source: string; n: number }
type ReportTally = { articles: number; sources: number; bySource: Tally[] }

const DAY = 86400

const when = (ts: number) =>
  new Date(ts * 1000).toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

type Row = { source: string; count: number; lastAt: number | null }

export function Feeds() {
  const [feed, setFeed] = useState<FeedResponse | null>(null)
  const [totals, setTotals] = useState<ReportTally | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    let live = true
    setLoading(true)
    setError('')
    Promise.all([
      get<FeedResponse>('/api/feed?limit=100&routine=hide'),
      get<{ outputs: ReportTally }>('/api/report?days=30'),
    ])
      .then(([f, r]) => {
        if (!live) return
        setFeed(f)
        setTotals({ articles: r.outputs.articles, sources: r.outputs.sources, bySource: r.outputs.bySource ?? [] })
      })
      .catch((err: unknown) => live && setError(err instanceof ApiError ? err.message : 'Could not read the sources.'))
      .finally(() => live && setLoading(false))
    return () => {
      live = false
    }
  }, [])

  useEffect(load, [load])

  const lastSeen = new Map<string, number>()
  for (const item of feed?.items ?? []) {
    const key = item.source || 'Unknown outlet'
    const prev = lastSeen.get(key) ?? 0
    if (item.publishedAt > prev) lastSeen.set(key, item.publishedAt)
  }
  const rows: Row[] = (totals?.bySource ?? []).map((s) => ({ source: s.source || 'Unknown outlet', count: s.n, lastAt: lastSeen.get(s.source || 'Unknown outlet') ?? null }))
  const now = Math.floor(Date.now() / 1000)
  const quiet = rows.filter((r) => r.lastAt !== null && now - r.lastAt > 2 * DAY).length
  const stories30 = totals?.articles ?? 0
  const moreSources = totals ? Math.max(0, totals.sources - rows.length) : 0

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-medium tracking-[-0.015em] text-fg">Feeds</h1>
          <p className="mt-1 text-[14px] text-muted">
            News sources that delivered stories in the last 30 days, and when each one last appeared.
          </p>
        </div>
        <Button type="button" variant="outline" size="lg" onClick={load}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Sources" value={totals ? totals.sources : '—'} note="Active in the last 30 days" />
        <StatCard label="Stories" value={totals ? stories30 : '—'} note="Same count as the 30 day report" />
        <StatCard label="Quiet sources" value={rows.length ? quiet : '—'} note="No story for 2 days or more" />
        <StatCard label="Last collection" value={feed?.lastPull ? when(feed.lastPull) : '—'} note="News puller run time" />
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-card border border-danger/30 bg-danger/10 px-4 py-3 text-[14px] text-danger">
          {error}
        </p>
      )}

      <div className="mt-4 rounded-card border border-line bg-surface/70 p-3 text-[12.5px] leading-relaxed text-muted">
        The news source list is shared by every organisation, so only the platform operator can add or remove a source. Do that in the
        full app.{' '}
        <a href="/workspace/" className="inline-flex items-center gap-1 text-brand-text hover:underline">
          Open the full app
          <ArrowUpRight className="size-3" aria-hidden />
        </a>
      </div>

      {loading && !feed && (
        <div className="mt-4 grid gap-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[52px] animate-pulse rounded-card border border-line bg-surface/60" />
          ))}
        </div>
      )}

      {!loading && !error && rows.length === 0 && (
        <div className="mt-4 rounded-card border border-line bg-surface p-8 text-center">
          <Rss className="mx-auto size-6 text-faint" aria-hidden />
          <p className="mt-2 text-[15px] text-fg">No source has delivered a story yet.</p>
          <p className="mt-1 text-[13.5px] text-muted">The puller reads every active feed every few minutes. Check again later.</p>
        </div>
      )}

      {rows.length > 0 && (
        <div className="mt-4">
          <Table>
            <TableCaption className="border-b border-line px-4 py-2.5 text-[12.5px] text-muted">
              The busiest outlets, {rows.length} of {totals?.sources ?? rows.length}. The report lists up to eight.
            </TableCaption>
            <TableHeader>
              <TableRow className="border-0">
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Stories</TableHead>
                <TableHead>Last story</TableHead>
                <TableHead>State</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const gap = r.lastAt === null ? null : now - r.lastAt
                const state = gap === null ? 'No story in the feed sample' : gap <= DAY ? 'Active today' : gap <= 2 * DAY ? 'Active yesterday' : 'Quiet'
                return (
                  <TableRow key={r.source}>
                    <TableCell className="text-fg">{r.source}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted">{r.count}</TableCell>
                    <TableCell className="text-muted">{r.lastAt ? when(r.lastAt) : '—'}</TableCell>
                    <TableCell>
                      <Badge variant={state === 'Quiet' ? 'warning' : 'default'}>{state}</Badge>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {moreSources > 0 && (
        <p className="mt-2 text-[12.5px] text-faint">
          {moreSources} more {moreSources === 1 ? 'outlet' : 'outlets'} carried {stories30 - rows.reduce((n, r) => n + r.count, 0)} of the stories and
          appear in none of the eight rows above.
        </p>
      )}

      {feed && (feed.hiddenRoutine > 0 || feed.hiddenDuplicates > 0) && (
        <p className="mt-2 text-[12.5px] text-faint">
          {feed.hiddenRoutine} routine weather or traffic {feed.hiddenRoutine === 1 ? 'bulletin' : 'bulletins'} and {feed.hiddenDuplicates} repeated wire {feed.hiddenDuplicates === 1 ? 'story' : 'stories'} were left out of the sample.
        </p>
      )}
    </section>
  )
}
