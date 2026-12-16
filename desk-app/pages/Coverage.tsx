import { useCallback, useEffect, useMemo, useState } from 'react'
import { ExternalLink, FileText, RefreshCw, Search } from 'lucide-react'

import { ApiError, get } from '../lib/api'
import { StatCard } from '../components/StatCard'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'

/* Coverage, on the commintelligence Functions:
     GET /api/client-coverage?portfolio=1&days=7|30         every client's count, tone and latest negative story
     GET /api/client-coverage?clientId=...&days=...&list=1  that client's stories, newest first
   The desk merges the clients' stories into one list, so a person reads the
   coverage of every client in one place. Nothing is invented: these are the
   rows the matcher already found in stored coverage. */

type Mention = {
  kind: 'news' | 'social'
  id: string
  title: string
  url: string
  source: string | null
  publishedAt: number
  sentiment: string | null
  matchedTerm: string | null
}

type PortfolioClient = {
  id: string
  name: string
  industry: string
  mentions: number
  positive: number
  neutral: number
  negative: number
  tagged: number
  netSentiment: number | null
  latestNegative: { title: string; url: string | null; source: string | null; publishedAt: number } | null
}

type Portfolio = { days: number; clients: PortfolioClient[]; total: number; from: string }
type MentionPage = { client: { id: string; name: string }; items: Mention[]; total: number; truncated: boolean }

type Story = Mention & { clientName: string }
type Tone = '' | 'Positive' | 'Neutral' | 'Negative'

const DAYS = [7, 30] as const
const MAX_CLIENTS_PER_LOAD = 6 // keeps one screen load to a few requests on a large portfolio

const when = (ts: number) =>
  new Date(ts * 1000).toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

const tone = (s: string | null) => (s === 'Positive' || s === 'Negative' ? s : 'Neutral')

const toneVariant: Record<string, 'positive' | 'negative' | 'default'> = {
  Positive: 'positive',
  Negative: 'negative',
  Neutral: 'default',
}

function TonePill({ value }: { value: string | null }) {
  const label = tone(value)
  return <Badge variant={toneVariant[label]}>{label}</Badge>
}

export function Coverage() {
  const [days, setDays] = useState<7 | 30>(7)
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  const [stories, setStories] = useState<Story[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toneFilter, setToneFilter] = useState<Tone>('')
  const [client, setClient] = useState('')
  const [query, setQuery] = useState('')

  const load = useCallback(() => {
    let live = true
    setLoading(true)
    setError('')
    get<Portfolio>(`/api/client-coverage?portfolio=1&days=${days}`)
      .then(async (p) => {
        if (!live) return
        setPortfolio(p)
        const wanted = p.clients.slice(0, MAX_CLIENTS_PER_LOAD)
        const pages = await Promise.all(
          wanted.map((c) =>
            get<MentionPage>(`/api/client-coverage?clientId=${encodeURIComponent(c.id)}&days=${days}&list=1&limit=50`).catch(() => null),
          ),
        )
        if (!live) return
        const merged: Story[] = []
        pages.forEach((page, i) => {
          if (!page) return
          for (const item of page.items) merged.push({ ...item, clientName: wanted[i].name })
        })
        merged.sort((a, b) => b.publishedAt - a.publishedAt)
        setStories(merged)
      })
      .catch((err: unknown) => live && setError(err instanceof ApiError ? err.message : 'Could not load the coverage.'))
      .finally(() => live && setLoading(false))
    return () => {
      live = false
    }
  }, [days])

  useEffect(load, [load])

  const clients = portfolio?.clients ?? []
  const shown = useMemo(() => {
    const term = query.trim().toLowerCase()
    return stories.filter((s) => {
      if (toneFilter && tone(s.sentiment) !== toneFilter) return false
      if (client && s.clientName !== client) return false
      if (term && !`${s.title} ${s.source ?? ''} ${s.clientName}`.toLowerCase().includes(term)) return false
      return true
    })
  }, [stories, toneFilter, client, query])

  const mentions = clients.reduce((n, c) => n + c.mentions, 0)
  const negative = clients.reduce((n, c) => n + c.negative, 0)
  const tagged = clients.reduce((n, c) => n + c.tagged, 0)
  const net = tagged ? Math.round(((clients.reduce((n, c) => n + c.positive, 0) - negative) / tagged) * 100) : null
  const covered = clients.filter((c) => c.mentions > 0).length
  const hidden = Math.max(0, clients.length - MAX_CLIENTS_PER_LOAD)

  const period = days === 7 ? 'last 7 days' : 'last 30 days'

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-medium tracking-[-0.015em] text-fg">Coverage</h1>
          <p className="mt-1 text-[14px] text-muted">
            {portfolio
              ? `${mentions} ${mentions === 1 ? 'story' : 'stories'} in the ${period} across ${clients.length} ${clients.length === 1 ? 'client' : 'clients'}.`
              : 'Loading coverage…'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-control border border-line-strong bg-surface-2 p-0.5" role="group" aria-label="Period">
            {DAYS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                aria-pressed={days === d}
                className={`h-11 rounded-[9px] px-3 text-[13px] sm:h-9 ${days === d ? 'bg-brand/15 text-fg' : 'text-muted hover:text-fg'}`}
              >
                {d} days
              </button>
            ))}
          </div>
          <Button type="button" variant="outline" onClick={load}>
            <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
            Refresh
          </Button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Stories" value={portfolio ? mentions : '—'} note={period} />
        <StatCard label="Negative" value={portfolio ? negative : '—'} note="Read these first" />
        <StatCard label="Net sentiment" value={net === null ? '—' : `${net > 0 ? '+' : ''}${net}`} note="Positive minus negative" />
        <StatCard label="Clients with coverage" value={portfolio ? `${covered} of ${clients.length}` : '—'} note={period} />
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-card border border-danger/30 bg-danger/10 px-4 py-3 text-[14px] text-danger">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="inline-flex flex-wrap gap-1" role="group" aria-label="Filter by sentiment">
          {([['', 'All'], ['Negative', 'Negative'], ['Neutral', 'Neutral'], ['Positive', 'Positive']] as const).map(([value, label]) => (
            <Button
              key={label}
              type="button"
              size="sm"
              variant={toneFilter === value ? 'default' : 'secondary'}
              aria-pressed={toneFilter === value}
              onClick={() => setToneFilter(value as Tone)}
            >
              {label}
            </Button>
          ))}
        </div>

        <Select value={client || 'all'} onValueChange={(v) => setClient(v === 'all' ? '' : v)}>
          <SelectTrigger className="h-11 w-[180px] sm:h-9" aria-label="Client">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All clients</SelectItem>
            {clients.map((c) => (
              <SelectItem key={c.id} value={c.name}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="relative ml-auto">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search coverage"
            aria-label="Search coverage"
            className="h-11 w-[230px] pl-9 sm:h-9"
          />
        </div>
      </div>

      {hidden > 0 && (
        <p className="mt-2 text-[12.5px] text-faint">Stories load for the first {MAX_CLIENTS_PER_LOAD} clients. Choose one to read the rest.</p>
      )}

      {loading && !portfolio && (
        <div className="mt-4 grid gap-2" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[74px] animate-pulse rounded-card border border-line bg-surface/60" />
          ))}
        </div>
      )}

      {!loading && !error && shown.length === 0 && (
        <Card className="mt-4 p-8 text-center">
          <FileText className="mx-auto size-6 text-faint" aria-hidden />
          <p className="mt-2 text-[15px] text-fg">{stories.length ? 'No story matches these filters.' : `No coverage in the ${period}.`}</p>
          <p className="mt-1 text-[13.5px] text-muted">
            {stories.length
              ? 'Clear the search, or choose another sentiment or client.'
              : clients.some((c) => c.mentions === 0)
                ? 'A client finds coverage through its watchlist. Check the terms on the Clients screen.'
                : 'Try the 30 day period.'}
          </p>
        </Card>
      )}

      <ul className="mt-4 grid gap-2">
        {shown.map((s) => (
          <li key={`${s.kind}-${s.id}`}>
            <Card className="p-3.5 transition-colors hover:border-line-strong">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  {/^https?:\/\//i.test(s.url || '') ? (
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-start gap-1.5 text-[15px] font-medium leading-snug text-fg hover:text-brand-text"
                    >
                      {s.title}
                      <ExternalLink className="mt-1 size-3.5 shrink-0 text-faint" aria-hidden />
                    </a>
                  ) : (
                    <p className="text-[15px] font-medium leading-snug text-fg">{s.title}</p>
                  )}
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted">
                    <Badge variant="outline">{s.clientName}</Badge>
                    <span>{s.source || 'Unknown outlet'}</span>
                    <span aria-hidden>·</span>
                    <span>{when(s.publishedAt)}</span>
                    {s.matchedTerm && <span className="text-faint">matched “{s.matchedTerm}”</span>}
                  </p>
                </div>
                <TonePill value={s.sentiment} />
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
