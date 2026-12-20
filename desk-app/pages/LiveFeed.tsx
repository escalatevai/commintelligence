import { ArrowUpRight, RefreshCw, Rss } from 'lucide-react'
import { useState } from 'react'

import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { EmptyNote, ErrorNote, LoadingRows, PageHead, toneVariant, when } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Real-Time Feed: the newest stored news stories (GET /api/feed), with the
   client and tone tags the classifier already gave them. */

type FeedItem = {
  id: string
  title: string
  url: string
  source: string | null
  publishedAt: number
  sector?: string | null
  sentiment?: string | null
  audience?: string | null
  matched?: string | null
}

type FeedData = { items: FeedItem[]; lastPull?: number | null; total?: number; hiddenRoutine?: number; hiddenDuplicates?: number }

export function LiveFeed() {
  const { data, error, loading, reload } = useLoad<FeedData>('/api/feed?limit=100&routine=hide')
  const [query, setQuery] = useState('')
  const [client, setClient] = useState('All')
  const items = data?.items ?? []
  const clients = Array.from(new Set(items.map((i) => i.matched).filter((m): m is string => !!m))).sort()
  const q = query.trim().toLowerCase()
  const shown = items.filter(
    (i) =>
      (client === 'All' || i.matched === client) &&
      (!q || `${i.title} ${i.source ?? ''} ${i.sector ?? ''}`.toLowerCase().includes(q)),
  )
  const negative = items.filter((i) => i.sentiment === 'Negative').length

  return (
    <section>
      <PageHead title="Real-Time Feed" sub="The newest stored news stories, with their source, sector and tone. The news is pulled about every 30 minutes.">
        <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search stories" aria-label="Search stories" className="w-[210px]" />
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Stories shown" value={data ? items.length : '—'} note={data?.total ? `${data.total} stored` : 'Newest first'} />
        <StatCard label="Negative" value={items.length ? negative : '—'} note="Tagged by the classifier" />
        <StatCard label="Clients matched" value={items.length ? clients.length : '—'} note="Named in these stories" />
        <StatCard label="Last collection" value={data?.lastPull ? when(data.lastPull) : '—'} note="News puller run time" />
      </div>

      {clients.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {['All', ...clients].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setClient(c)}
              className={
                client === c
                  ? 'rounded-full border border-brand/40 bg-brand/12 px-3 py-1 text-[12.5px] text-brand-text'
                  : 'rounded-full border border-line px-3 py-1 text-[12.5px] text-muted hover:text-fg'
              }
            >
              {c}
            </button>
          ))}
        </div>
      )}

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows count={4} />}

      {!loading && !error && data && shown.length === 0 && (
        <EmptyNote icon={Rss} title={items.length ? 'No story matches those filters.' : 'No stories yet.'} text={items.length ? 'Clear the search or pick another client.' : 'The news puller adds stories as it runs. Check again shortly.'} />
      )}

      {shown.length > 0 && (
        <div className="mt-4 grid gap-2">
          {shown.slice(0, 60).map((it) => (
            <Card key={it.id} className="flex flex-wrap items-start gap-3 p-4 transition-colors hover:border-line-strong">
              <div className="min-w-0 flex-1">
                <a href={it.url} target="_blank" rel="noreferrer" className="text-[14.5px] leading-snug text-fg hover:text-brand-text hover:underline">
                  {it.title}
                </a>
                <p className="mt-1 text-[12.5px] text-muted">
                  {[it.source, when(it.publishedAt), it.sector].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                {it.matched && <Badge variant="outline">{it.matched}</Badge>}
                {it.sentiment && <Badge variant={toneVariant(it.sentiment)}>{it.sentiment}</Badge>}
                <a href={it.url} target="_blank" rel="noreferrer" aria-label="Open story" className="-my-2 -mr-2 inline-flex size-11 items-center justify-center text-faint hover:text-brand-text sm:m-0 sm:size-auto">
                  <ArrowUpRight className="size-4" aria-hidden />
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}
      {shown.length > 60 && <p className="mt-2 text-[12.5px] text-faint">Showing 60 of {shown.length} stories. Search to narrow the list.</p>}
    </section>
  )
}
