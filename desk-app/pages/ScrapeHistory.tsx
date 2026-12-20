import { useState, useEffect } from 'react'
import { get } from '../lib/api'
import { Card } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { PageHead } from '../components/Bits'
import { Loader2, Search, ArrowUpRight } from 'lucide-react'

type ScrapedPage = {
  url: string
  title: string
  description: string
  source: string
  publishedAt: number | null
  fetchedAt: number
}

export function ScrapeHistory() {
  const [history, setHistory] = useState<ScrapedPage[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [searchResults, setSearchResults] = useState<ScrapedPage[]>([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    get<{ history: ScrapedPage[]; total: number }>('/api/scrape-history?limit=50')
      .then((r) => { setHistory(r.history); setTotal(r.total) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const doSearch = async () => {
    if (!query.trim()) return
    setSearching(true)
    try {
      const r = await get<{ results: ScrapedPage[] }>('/api/scrape-search?q=' + encodeURIComponent(query.trim()))
      setSearchResults(r.results)
    } catch {
      setSearchResults([])
    } finally {
      setSearching(false)
    }
  }

  const list = query.trim() ? searchResults : history

  return (
    <section>
      <PageHead title="Scrape History" sub="Recently scraped pages. Search within cached content or re-run a scrape." />

      <div className="mt-5 flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && doSearch()}
          placeholder="Search scraped pages..."
          className="flex-1 rounded-control border border-line bg-surface px-3 py-2 text-[13px] text-fg"
        />
        <Button onClick={doSearch} disabled={searching}>
          {searching ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
          Search
        </Button>
      </div>

      {loading ? (
        <div className="mt-5 text-center text-muted">Loading...</div>
      ) : list.length === 0 ? (
        <div className="mt-5 rounded-card border border-line bg-surface/60 p-6 text-center">
          <p className="text-[13.5px] text-muted">No scraped pages yet.</p>
        </div>
      ) : (
        <div className="mt-5 grid gap-3">
          {list.map((p, i) => (
            <Card key={i} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1 text-[14px] leading-snug text-fg hover:text-brand-text hover:underline">
                    {p.title}
                    <ArrowUpRight className="mt-0.5 size-3.5 shrink-0" />
                  </a>
                  <p className="mt-0.5 text-[12px] text-muted">{p.source} · {p.description?.slice(0, 120)}</p>
                </div>
                <span className="text-[11px] text-faint whitespace-nowrap">{new Date(p.fetchedAt * 1000).toLocaleDateString()}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!query && total > 50 && (
        <p className="mt-3 text-[12px] text-muted">Showing 50 of {total} scraped pages.</p>
      )}
    </section>
  )
}