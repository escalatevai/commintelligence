import { useCallback, useEffect, useState } from 'react'
import { BarChart3, RefreshCw } from 'lucide-react'

import { ApiError, get } from '../lib/api'
import { StatCard } from '../components/StatCard'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Label } from '../components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'

/* Reports, on GET /api/report from the commintelligence Functions.
   It counts what D1 already holds: articles, outlets, sentiment and audiences,
   for the whole organisation or for one client. The desk shows the numbers as
   they come back and never estimates the missing ones. */

type Tally = { source: string; n: number }
type Audience = { audience: string; articles: number; netSentiment: number | null }

type Report = {
  days: number
  scope: { type: 'organisation' | 'client'; clientId?: string; name?: string }
  needsWatchlist?: boolean
  outputs: { articles: number; sources: number; bySource: Tally[]; channels: string[] }
  outcomes: { sentimentMix: { Positive: number; Neutral: number; Negative: number }; netSentiment: number | null; byAudience: Audience[] }
  dataQuality: { total: number; tagged: number; withAudience: number }
}

type Client = { id: string; name: string }

const PERIODS = [7, 30, 90] as const

export function Reports() {
  const [days, setDays] = useState<7 | 30 | 90>(30)
  const [clientId, setClientId] = useState('')
  const [report, setReport] = useState<Report | null>(null)
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    let live = true
    setLoading(true)
    setError('')
    get<Report>(`/api/report?days=${days}${clientId ? `&clientId=${encodeURIComponent(clientId)}` : ''}`)
      .then((r) => live && setReport(r))
      .catch((err: unknown) => live && setError(err instanceof ApiError ? err.message : 'Could not build the report.'))
      .finally(() => live && setLoading(false))
    return () => {
      live = false
    }
  }, [days, clientId])

  useEffect(load, [load])
  useEffect(() => {
    get<{ clients: Client[] }>('/api/clients')
      .then((d) => setClients(d.clients ?? []))
      .catch(() => setClients([]))
  }, [])

  const mix = report?.outcomes.sentimentMix
  const tagged = mix ? mix.Positive + mix.Neutral + mix.Negative : 0
  const net = report?.outcomes.netSentiment ?? null
  const isClient = report?.scope.type === 'client'
  const scopeName = isClient ? (report?.scope.name ?? 'This client') : 'All stored news'
  const biggest = report?.outputs.bySource[0]?.n ?? 0

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-medium tracking-[-0.015em] text-fg">Reports</h1>
          <p className="mt-1 text-[14px] text-muted">
            {report
              ? isClient
                ? `${scopeName} · the last ${report.days} days of coverage that names this client.`
                : `All stored news · the last ${report.days} days. These numbers include stories that name none of your clients.`
              : 'Building the report…'}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="inline-flex rounded-control border border-line-strong bg-surface-2 p-0.5" role="group" aria-label="Period">
            {PERIODS.map((d) => (
              <Button
                key={d}
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDays(d)}
                aria-pressed={days === d}
                className={`h-9 rounded-[9px] px-3 text-[13px] ${days === d ? 'bg-brand/15 text-fg hover:bg-brand/15 hover:text-fg' : ''}`}
              >
                {d} days
              </Button>
            ))}
          </div>
          <Label className="w-[190px]">
            <span className="sr-only">Client</span>
            <Select value={clientId || 'all'} onValueChange={(v) => setClientId(v === 'all' ? '' : v)}>
              <SelectTrigger aria-label="Client">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All clients</SelectItem>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Label>
          <Button type="button" variant="outline" size="lg" onClick={load}>
            <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-card border border-danger/30 bg-danger/10 px-4 py-3 text-[14px] text-danger">
          {error}
        </p>
      )}

      {report && !isClient && (
        <p className="mt-5 rounded-card border border-line bg-surface px-4 py-3 text-[13.5px] leading-relaxed text-muted">
          <span className="text-fg">This is the whole news file, not your clients' coverage.</span> Every stored story in the period counts,
          including stories that name no client. For the stories that name your clients, open Coverage. Choose one client above to report on
          that client only.
        </p>
      )}

      {report?.needsWatchlist && (
        <p className="mt-5 rounded-card border border-amber/30 bg-amber/10 px-4 py-3 text-[14px] text-amber">
          {scopeName} has no watchlist yet, so its report would be empty. Add watchlist terms on the full app, or choose another client.
        </p>
      )}

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard
          label={isClient ? 'Articles' : 'Stories stored'}
          value={report ? report.outputs.articles : '—'}
          note={`last ${report?.days ?? days} days`}
        />
        <StatCard label="Outlets" value={report ? report.outputs.sources : '—'} note={isClient ? 'Distinct news sources' : 'Distinct outlets in the news file'} />
        <StatCard
          label="Net sentiment"
          value={net === null ? '—' : `${net > 0 ? '+' : ''}${net}`}
          note={tagged ? `${tagged} tagged stories` : 'No tagged stories yet'}
        />
        <StatCard
          label="Tagged"
          value={report ? `${report.dataQuality.tagged} of ${report.dataQuality.total}` : '—'}
          note="AI reads the tone; a person reviews"
        />
      </div>

      {loading && !report && (
        <div className="mt-4 grid gap-2" aria-busy="true">
          {[0, 1].map((i) => (
            <div key={i} className="h-[120px] animate-pulse rounded-card border border-line bg-surface/60" />
          ))}
        </div>
      )}

      {report && !report.needsWatchlist && (
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <Card className="p-4">
            <h2 className="text-[14.5px] font-medium text-fg">Tone of coverage</h2>
            {tagged === 0 ? (
              <p className="mt-2 text-[13.5px] text-muted">No tagged stories in this period.</p>
            ) : (
              <ul className="mt-3 grid gap-2">
                {(['Positive', 'Neutral', 'Negative'] as const).map((key) => (
                  <li key={key}>
                    <div className="flex items-center justify-between text-[13px] text-muted">
                      <span>{key}</span>
                      <span className="tabular-nums text-fg">
                        {mix?.[key] ?? 0} · {tagged ? Math.round(((mix?.[key] ?? 0) / tagged) * 100) : 0}%
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-2">
                      <div
                        className={key === 'Positive' ? 'h-full bg-brand' : key === 'Negative' ? 'h-full bg-danger' : 'h-full bg-line-strong'}
                        style={{ width: `${tagged ? Math.round(((mix?.[key] ?? 0) / tagged) * 100) : 0}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {report.outputs.channels.length > 0 && (
              <p className="mt-3 text-[12.5px] text-faint">Channels: {report.outputs.channels.join(' · ')}</p>
            )}
          </Card>

          <Card className="p-4">
            <h2 className="text-[14.5px] font-medium text-fg">Busiest outlets</h2>
            <p className="mt-1 text-[12.5px] text-faint">
              The report lists up to eight. The outlet count above is the true total.
            </p>
            {report.outputs.bySource.length === 0 ? (
              <p className="mt-2 text-[13.5px] text-muted">No stories in this period.</p>
            ) : (
              <ul className="mt-3 grid gap-2">
                {report.outputs.bySource.map((s) => (
                  <li key={s.source}>
                    <div className="flex items-center justify-between text-[13px] text-muted">
                      <span className="truncate">{s.source || 'Unknown outlet'}</span>
                      <span className="tabular-nums text-fg">{s.n}</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full bg-brand/70" style={{ width: `${biggest ? Math.round((s.n / biggest) * 100) : 0}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-4">
            <h2 className="text-[14.5px] font-medium text-fg">Audiences</h2>
            {report.outcomes.byAudience.length === 0 ? (
              <p className="mt-2 text-[13.5px] text-muted">No story in this period is tagged with an audience.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {report.outcomes.byAudience.map((a) => (
                  <li key={a.audience} className="flex items-center justify-between py-2 text-[13.5px]">
                    <span className="text-fg">{a.audience}</span>
                    <span className="text-muted">
                      {a.articles} {a.articles === 1 ? 'story' : 'stories'}
                      {a.netSentiment !== null && <span className="ml-2 tabular-nums text-fg">{a.netSentiment > 0 ? '+' : ''}{a.netSentiment}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-4">
            <h2 className="text-[14.5px] font-medium text-fg">What these numbers cover</h2>
            <ul className="mt-2 grid gap-1.5 text-[13px] text-muted">
              <li>
                {report.dataQuality.total} stored {report.dataQuality.total === 1 ? 'story' : 'stories'} in the period, {report.dataQuality.tagged} tagged by AI.
              </li>
              <li>{report.dataQuality.withAudience} tagged with an audience.</li>
              <li>Tone is an AI estimate. A person reviews it before it goes to a client.</li>
              <li>The report counts stored coverage only. It does not estimate reach or readership.</li>
            </ul>
            <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-faint">
              <BarChart3 className="size-3.5" aria-hidden />
              Source: /api/report
            </p>
          </Card>
        </div>
      )}
    </section>
  )
}
