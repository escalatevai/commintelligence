import { RefreshCw, Scale } from 'lucide-react'
import { useState } from 'react'

import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { DaysSelect, EmptyNote, ErrorNote, LoadingRows, PageHead, when } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* 3R Watch: stories about race, religion and royalty (GET /api/r3?days=).
   The watch tracks issues in Malaysian coverage, not individuals. */

type Story = {
  id: string
  title: string
  url?: string
  source?: string | null
  publishedAt?: number
  categories?: string[]
  cat?: string
}

type R3Data = {
  summary: { days: number; issues: number; mentions: number; issuesLast24h: number; byCat: Record<string, number> }
  stories: Story[]
}

const CATS: Record<string, string> = { race: 'Race', religion: 'Religion', royalty: 'Royalty' }

export function R3() {
  const [days, setDays] = useState(7)
  const { data, error, loading, reload } = useLoad<R3Data>(`/api/r3?days=${days}`)
  const s = data?.summary
  const stories = data?.stories ?? []

  return (
    <section>
      <PageHead title="3R Watch" sub="Stories that touch race, religion or royalty. A watch on issues in the coverage, not a judgement about any person or group.">
        <DaysSelect value={days} onChange={setDays} options={[7, 30]} />
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Issues" value={s ? s.issues : '—'} note={`Last ${days} days`} />
        <StatCard label="Mentions" value={s ? s.mentions : '—'} note="Matched stories" />
        <StatCard label="New · 24h" value={s ? s.issuesLast24h : '—'} note="Issues first seen today" />
        {Object.entries(s?.byCat ?? {}).map(([k, v]) => (
          <StatCard key={k} label={CATS[k] ?? k} value={v} note="Issues in this group" />
        ))}
      </div>

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows />}

      {!loading && !error && data && stories.length === 0 && (
        <EmptyNote icon={Scale} title="No 3R issues in this period." text="No stored story matched the race, religion or royalty rules. Try 30 days." />
      )}

      {stories.length > 0 && (
        <div className="mt-5 grid gap-2">
          {stories.map((st) => (
            <Card key={st.id} className="flex flex-wrap items-start gap-3 p-4 transition-colors hover:border-line-strong">
              <div className="min-w-0 flex-1">
                {st.url ? (
                  <a href={st.url} target="_blank" rel="noreferrer" className="text-[14.5px] leading-snug text-fg hover:text-brand-text hover:underline">
                    {st.title}
                  </a>
                ) : (
                  <p className="text-[14.5px] leading-snug text-fg">{st.title}</p>
                )}
                <p className="mt-1 text-[12.5px] text-muted">
                  {[st.source, when(st.publishedAt)].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-1.5">
                {(st.categories ?? (st.cat ? [st.cat] : [])).map((c) => (
                  <Badge key={c} variant="outline">
                    {CATS[c.toLowerCase()] ?? c}
                  </Badge>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}
