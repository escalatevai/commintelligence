import { useCallback, useEffect, useState } from 'react'
import { Building2, Globe2, Lock, MapPin, RefreshCw, Tags } from 'lucide-react'

import { ApiError, get } from '../lib/api'
import { StatCard } from '../components/StatCard'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'

/* Clients, on GET /api/clients from the commintelligence Functions.
   The desk shows the company, its sector, home state and watchlist, because
   those are the fields the live matcher uses to find coverage. */

type Watchlist = { include?: string[]; exclude?: string[]; competitors?: string[] } | null

type Client = {
  id: string
  name: string
  industry: string
  homeState: string | null
  website: string | null
  logoUrl: string | null
  watchlist: Watchlist
  restricted: boolean
}

type ClientsResponse = { clients: Client[]; total: number; max: number; canDelete: boolean }

const host = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')

export function Clients() {
  const [data, setData] = useState<ClientsResponse | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    get<ClientsResponse>('/api/clients')
      .then((d) => {
        setData(d)
        setError('')
      })
      .catch((err: unknown) => setError(err instanceof ApiError ? err.message : 'Could not load the clients.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  const clients = data?.clients ?? []
  const shown = query.trim()
    ? clients.filter((c) => `${c.name} ${c.industry} ${c.watchlist?.include?.join(' ') ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))
    : clients
  const terms = clients.reduce((n, c) => n + (c.watchlist?.include?.length ?? 0), 0)
  const restricted = clients.filter((c) => c.restricted).length

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-medium tracking-[-0.015em] text-fg">Clients</h1>
          <p className="mt-1 text-[14px] text-muted">
            {data ? `${data.total} of ${data.max} on this plan. Each client's watchlist is what the desk matches against.` : 'Loading clients…'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clients"
            aria-label="Search clients"
            className="w-[210px]"
          />
          <Button type="button" variant="outline" onClick={load}>
            <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
            Refresh
          </Button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Clients" value={clients.length} note={data ? `${data.total} active` : undefined} />
        <StatCard label="Watchlist terms" value={terms} note="Matched against every story" />
        <StatCard label="Restricted" value={restricted} note="Visible to chosen people only" />
        <StatCard label="Plan limit" value={data?.max ?? '—'} note="Active clients" />
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-card border border-danger/30 bg-danger/10 px-4 py-3 text-[14px] text-danger">
          {error}
        </p>
      )}

      {loading && !data && (
        <div className="mt-5 grid gap-3 md:grid-cols-2 2xl:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[186px] animate-pulse rounded-card border border-line bg-surface/60" />
          ))}
        </div>
      )}

      {!loading && !error && shown.length === 0 && (
        <Card className="mt-5 p-8 text-center">
          <Building2 className="mx-auto size-6 text-faint" aria-hidden />
          <p className="mt-2 text-[15px] text-fg">{clients.length ? 'No client matches that search.' : 'No clients yet.'}</p>
          <p className="mt-1 text-[13.5px] text-muted">
            {clients.length ? 'Clear the search to see them all.' : 'This desk lists clients. There is no form to add one here yet.'}
          </p>
        </Card>
      )}

      <div className="mt-5 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {shown.map((c) => {
          const include = c.watchlist?.include ?? []
          const exclude = c.watchlist?.exclude ?? []
          return (
            <Card key={c.id} className="p-4 transition-colors hover:border-line-strong">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-card-sm bg-brand/12 text-[15px] font-medium text-brand-text">
                  {c.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-[16.5px] font-medium text-fg">{c.name}</h2>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted">
                    <span>{c.industry || 'No sector set'}</span>
                    {c.homeState && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3" aria-hidden />
                        {c.homeState}
                      </span>
                    )}
                    {c.restricted && (
                      <span className="inline-flex items-center gap-1 text-amber">
                        <Lock className="size-3" aria-hidden />
                        Restricted
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {c.website && (
                <a
                  href={c.website}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-brand-text hover:underline"
                >
                  <Globe2 className="size-3.5" aria-hidden />
                  {host(c.website)}
                </a>
              )}

              <div className="mt-3 border-t border-line pt-3">
                <p className="flex items-center gap-1.5 text-[11.5px] uppercase tracking-[0.08em] text-faint">
                  <Tags className="size-3.5" aria-hidden />
                  Watchlist · {include.length}
                </p>
                {include.length ? (
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {include.slice(0, 6).map((t) => (
                      <li key={t}>
                        <Badge variant="outline">{t}</Badge>
                      </li>
                    ))}
                    {include.length > 6 && <li className="px-1 py-0.5 text-[12px] text-faint">+{include.length - 6} more</li>}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-[12.5px] text-faint">No include terms. This client finds no coverage.</p>
                )}
                {exclude.length > 0 && <p className="mt-2 text-[12px] text-faint">Excludes: {exclude.join(' · ')}</p>}
              </div>
            </Card>
          )
        })}
      </div>
    </section>
  )
}
