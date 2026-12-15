import { useState } from 'react'
import { useMemo } from 'react'
import { CircleAlert, FileText, MessageCircle, Search, ShieldAlert } from 'lucide-react'

import { Badge, channelTone, riskTone } from '../components/Badge'
import { ButtonLink } from '../components/Button'
import { Card } from '../components/Card'
import { Container } from '../components/Container'
import { MiniSelect } from '../components/Field'
import { EmptyState, Notice, Skeleton } from '../components/Misc'
import { SentimentPill } from '../components/Score'
import { Tabs } from '../components/Tabs'
import { CHANNELS, CHANNEL_LABEL, LANG_LABEL, RISK_LABEL, RISK_THRESHOLD } from '../data'
import type { Channel, MentionRow } from '../data'
import { get } from '../lib/api'
import { useClients, useCoverage } from '../lib/desk'
import type { SearchResponse } from '../lib/desk'
import { formatDateTime } from '../lib/format'
import { Link } from '../lib/router'
import { useStored } from '../lib/storage'
import { netSentiment, shareOfVoice } from '../shared/sentiment'
import { useEffect } from 'react'

type Filter = 'all' | 'risk' | 'negative' | 'whatsapp' | 'untriaged'

const flagged = (m: MentionRow) => m.risk.flag !== 'none' && m.risk.confidence >= RISK_THRESHOLD

/** Coverage: every clipping D1 holds, filterable, sortable and searchable through Vectorize. */
export function Coverage() {
  const { data, error, loading, reload } = useCoverage()
  const { data: clientData } = useClients()
  const [filter, setFilter] = useStored<Filter>('ui:coverage-filter', 'all')
  const [client, setClient] = useStored<string>('ui:coverage-client', '')
  const [channel, setChannel] = useStored<'' | Channel>('ui:coverage-channel', '')
  const [sort, setSort] = useStored<'recent' | 'worst' | 'reach'>('ui:coverage-sort', 'recent')
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<SearchResponse | null>(null)
  const [searching, setSearching] = useState(false)

  const items = useMemo(() => data?.items ?? [], [data])
  const clients = clientData?.clients ?? []

  useEffect(() => {
    const term = q.trim()
    if (term.length < 2) {
      setHits(null)
      return
    }
    let live = true
    setSearching(true)
    const timer = window.setTimeout(() => {
      get<SearchResponse>(`/api/search?q=${encodeURIComponent(term)}${client ? `&client=${encodeURIComponent(client)}` : ''}`)
        .then((r) => live && setHits(r))
        .catch(() => live && setHits(null))
        .finally(() => live && setSearching(false))
    }, 350)
    return () => {
      live = false
      window.clearTimeout(timer)
    }
  }, [q, client])

  const matches = (f: Filter, m: MentionRow) =>
    f === 'all' || (f === 'risk' ? flagged(m) : f === 'negative' ? m.tags.sentiment === 'negative' : f === 'whatsapp' ? m.channel === 'whatsapp' : m.triage.status === 'new')

  const base = hits ? hits.items : items
  const rows = useMemo(
    () =>
      base
        .filter((m) => matches(filter, m) && (!client || m.clientId === client) && (!channel || m.channel === channel))
        .sort((a, b) => (sort === 'worst' ? a.tags.score - b.tags.score : sort === 'reach' ? b.reach - a.reach : b.publishedAt.localeCompare(a.publishedAt))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [base, filter, client, channel, sort],
  )

  const count = (f: Filter) => items.filter((m) => matches(f, m)).length
  const net = netSentiment(items.map((m) => m.tags.score))
  const riskCount = items.filter(flagged).length
  const worst = clients.length ? Math.max(...clients.map((c) => shareOfVoice(items.filter((m) => m.clientId === c.id).length, Math.max(items.length, 1)))) : 0

  return (
    <Container wide className="py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] leading-tight font-normal tracking-[-0.025em]">Coverage</h1>
          <p className="mt-1 text-[15px] text-muted">
            {items.length} items across {clients.length} clients. Net sentiment {net > 0 ? '+' : ''}
            {net}, {riskCount} risk flags to read.
          </p>
        </div>
        <div className="flex gap-2">
          <ButtonLink href="/feeds" variant="secondary">
            Manage feeds
          </ButtonLink>
          <ButtonLink href="/drafts">Write a draft</ButtonLink>
        </div>
      </div>

      {error && (
        <Notice tone="error" title="The desk is not answering" className="mt-5" action={<button type="button" onClick={reload} className="shrink-0 rounded-[8px] bg-white/8 px-3 py-1.5 text-[13px] text-fg hover:bg-white/12">Retry</button>}>
          {error} Check that the Worker is running and the D1 migrations are applied.
        </Notice>
      )}

      <dl className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Items today', value: String(items.filter((m) => m.publishedAt.startsWith('2026-12-14')).length), icon: <FileText className="size-4" /> },
          { label: 'Risk flags above threshold', value: String(riskCount), icon: <ShieldAlert className="size-4" /> },
          { label: 'Client WhatsApp items', value: String(items.filter((m) => m.channel === 'whatsapp').length), icon: <MessageCircle className="size-4" /> },
          { label: 'Largest client share of voice', value: `${worst}%`, icon: <CircleAlert className="size-4" /> },
        ].map((s) => (
          <Card key={s.label} className="flex items-center gap-3 p-4">
            <span aria-hidden className="grid size-9 place-items-center rounded-[10px] bg-brand/10 text-brand-text">
              {s.icon}
            </span>
            <div className="min-w-0">
              <dt className="truncate text-[12.5px] text-muted">{s.label}</dt>
              <dd className="text-[22px] leading-tight tabular-nums">{loading ? '–' : s.value}</dd>
            </div>
          </Card>
        ))}
      </dl>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Tabs
          idBase="cov"
          panel={false}
          label="Coverage filter"
          value={filter}
          onChange={setFilter}
          items={[
            { id: 'all', label: 'All', count: count('all') },
            { id: 'risk', label: 'Risk flags', count: count('risk') },
            { id: 'negative', label: 'Negative', count: count('negative') },
            { id: 'whatsapp', label: 'WhatsApp', count: count('whatsapp') },
            { id: 'untriaged', label: 'Untriaged', count: count('untriaged') },
          ]}
        />
        <div className="ml-auto flex w-full flex-wrap gap-2 sm:w-auto">
          <label className="relative min-w-0 flex-1 basis-full sm:basis-64">
            <span className="sr-only">Search coverage</span>
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search coverage (semantic)"
              className="h-10 w-full rounded-[10px] bg-surface-2 pr-3 pl-9 text-[14px] ring-1 ring-inset ring-line-strong placeholder:text-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/80"
            />
          </label>
          <MiniSelect label="Client" value={client} onChange={(e) => setClient(e.target.value)}>
            <option value="">All clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </MiniSelect>
          <MiniSelect label="Channel" value={channel} onChange={(e) => setChannel(e.target.value as '' | Channel)}>
            <option value="">All channels</option>
            {CHANNELS.map((c) => (
              <option key={c} value={c}>
                {CHANNEL_LABEL[c]}
              </option>
            ))}
          </MiniSelect>
          <MiniSelect label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="recent">Most recent</option>
            <option value="worst">Most negative</option>
            <option value="reach">Largest reach</option>
          </MiniSelect>
        </div>
      </div>

      {q.trim().length >= 2 && hits && (
        <p className="mt-3 text-[13px] text-muted">
          {hits.items.length} results from {hits.mode === 'vectorize' ? 'Vectorize semantic search' : 'D1 text search (Vectorize not reachable here)'}
          {searching && ' · updating'}
        </p>
      )}

      {loading ? (
        <div className="mt-6 grid gap-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={<Search className="size-5" />}
          title={items.length === 0 ? 'No coverage yet' : 'No coverage matches'}
          body={items.length === 0 ? 'D1 has no coverage rows. Apply the migrations, then ingest an item or seed the desk.' : 'Try another filter, or clear the search.'}
          action={
            <ButtonLink href="/feeds" variant="secondary">
              Check the feeds
            </ButtonLink>
          }
        />
      ) : (
        <Card className="mt-6 overflow-hidden">
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Coverage table">
            <table className="w-full min-w-[940px] text-left text-[14.5px]">
              <caption className="sr-only">Coverage, sorted by {sort}</caption>
              <thead className="border-b text-[13px] text-muted">
                <tr>
                  <th scope="col" className="px-5 py-3 font-normal">Story</th>
                  <th scope="col" className="px-3 py-3 font-normal">Client</th>
                  <th scope="col" className="px-3 py-3 font-normal">Channel</th>
                  <th scope="col" className="px-3 py-3 font-normal">Sentiment</th>
                  <th scope="col" className="px-3 py-3 font-normal">Risk</th>
                  <th scope="col" className="px-5 py-3 font-normal">Published</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => {
                  const name = clients.find((c) => c.id === m.clientId)?.name ?? m.clientId
                  return (
                    <tr key={m.id} className="border-b border-white/5 transition-colors last:border-0 hover:bg-white/3">
                      <td className="max-w-[420px] px-5 py-3">
                        <Link href={`/signals/${m.id}`} className="inline-flex min-h-10 items-start rounded py-1 text-left font-medium text-fg hover:text-brand-text sm:min-h-0">
                          {m.title}
                        </Link>
                        <p className="truncate text-[13px] text-muted">
                          {m.outlet} · {LANG_LABEL[m.lang]} · {(m.reach / 1000).toFixed(1)}k reach
                        </p>
                      </td>
                      <td className="px-3 py-3 text-muted">{name}</td>
                      <td className="px-3 py-3">
                        <Badge tone={channelTone[m.channel]}>{CHANNEL_LABEL[m.channel]}</Badge>
                      </td>
                      <td className="px-3 py-3">
                        <SentimentPill value={m.tags.score} />
                      </td>
                      <td className="px-3 py-3">
                        {m.risk.flag === 'none' ? (
                          <span className="text-[13.5px] text-faint">None</span>
                        ) : (
                          <span className="inline-flex flex-wrap items-center gap-1.5">
                            <Badge tone={riskTone[m.risk.flag]}>{RISK_LABEL[m.risk.flag]}</Badge>
                            <span className="text-[12.5px] text-faint tabular-nums">{Math.round(m.risk.confidence * 100)}%</span>
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-muted">
                        {formatDateTime(m.publishedAt)}
                        {m.triage.status !== 'new' && (
                          <span className="mt-1 block">
                            <Badge tone={m.triage.status === 'escalated' ? 'amber' : 'neutral'} className="h-5 text-[11.5px]">
                              {m.triage.status === 'escalated' ? 'Escalated' : 'Dismissed'}
                            </Badge>
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </Container>
  )
}
