import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { ExternalLink, RefreshCw, Search } from 'lucide-react'

import { ApiError, get, post } from '../lib/api'
import { StatCard } from '../components/StatCard'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'

/* Clippings, on the commintelligence Functions:
     GET  /api/clippings[?kind=&clientId=&q=]   every clipping kept for this organisation
     POST /api/clippings                        add one
   A clipping is a print, TV, radio, video, audio, social or web item your team
   kept for a client. Sentiment is set by a person, never by the machine. */

type Clipping = {
  id: string
  kind: string
  title: string
  outlet: string | null
  programme: string | null
  airedAt: string | null
  url: string | null
  audienceFigure: number | null
  audienceSource: string | null
  sentiment: string | null
  notes: string | null
  caseId: string | null
  caseStatus: string | null
  clientName: string | null
  campaignName: string | null
}

type Resp = {
  clippings: Clipping[]
  stats: { total: number; byKind: Record<string, number>; bySentiment: Record<string, number>; enteredAudience: number; withAudience: number }
  kinds: { key: string; label: string }[]
}

type ClientLite = { id: string; name: string }

const SENTIMENTS = ['none', 'Positive', 'Neutral', 'Negative'] as const

const number = (n: number) => n.toLocaleString('en-MY')
const when = (s: string | null) => (s ? s.slice(0, 10) : 'No date')

const toneVariant: Record<string, 'positive' | 'negative' | 'default'> = {
  Positive: 'positive',
  Neutral: 'default',
  Negative: 'negative',
}

export function Clippings() {
  const [data, setData] = useState<Resp | null>(null)
  const [clients, setClients] = useState<ClientLite[]>([])
  const [kind, setKind] = useState('all')
  const [client, setClient] = useState('all')
  const [typed, setTyped] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // The add form.
  const [open, setOpen] = useState(false)
  const [fKind, setFKind] = useState('web')
  const [fTitle, setFTitle] = useState('')
  const [fOutlet, setFOutlet] = useState('')
  const [fDate, setFDate] = useState('')
  const [fSentiment, setFSentiment] = useState('none')
  const [fUrl, setFUrl] = useState('')
  const [fNotes, setFNotes] = useState('')
  const [fClient, setFClient] = useState('none')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    const params = new URLSearchParams()
    if (kind !== 'all') params.set('kind', kind)
    if (client !== 'all') params.set('clientId', client)
    if (query) params.set('q', query)
    const qs = params.toString()
    get<Resp>(`/api/clippings${qs ? `?${qs}` : ''}`)
      .then(setData)
      .catch((err: unknown) => setError(err instanceof ApiError ? err.message : 'Could not load the clippings.'))
      .finally(() => setLoading(false))
  }, [kind, client, query])

  useEffect(load, [load])

  useEffect(() => {
    get<{ clients: ClientLite[] }>('/api/clients')
      .then((d) => setClients(d.clients ?? []))
      .catch(() => setClients([]))
  }, [])

  const add = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setFormError('')
    try {
      await post('/api/clippings', {
        kind: fKind,
        title: fTitle,
        outlet: fOutlet || undefined,
        airedAt: fDate || undefined,
        sentiment: fSentiment === 'none' ? undefined : fSentiment,
        url: fUrl || undefined,
        notes: fNotes || undefined,
        clientId: fClient === 'none' ? undefined : fClient,
      })
      setFTitle('')
      setFOutlet('')
      setFDate('')
      setFSentiment('none')
      setFUrl('')
      setFNotes('')
      setOpen(false)
      load()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not save the clipping.')
    } finally {
      setBusy(false)
    }
  }

  const rows = data?.clippings ?? []
  const kinds = data?.kinds ?? []
  const stats = data?.stats
  const label = useMemo(() => Object.fromEntries(kinds.map((k) => [k.key, k.label])), [kinds])
  const withCase = rows.filter((r) => r.caseId).length
  const positive = stats?.bySentiment.Positive ?? 0
  const negative = stats?.bySentiment.Negative ?? 0

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-medium tracking-[-0.02em] text-fg">Clippings</h1>
          <p className="mt-1 text-[14px] text-muted">Print, broadcast, social and web items kept for your clients.</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" onClick={() => setOpen((v) => !v)}>
            {open ? 'Close the form' : 'Add a clipping'}
          </Button>
          <Button type="button" variant="outline" onClick={load}>
            <RefreshCw className={loading ? 'size-3.5 animate-spin' : 'size-3.5'} aria-hidden /> Refresh
          </Button>
        </div>
      </div>

      {open && (
        <Card className="mt-4 p-4">
          <form onSubmit={add}>
            <p className="text-[14.5px] font-medium text-fg">New clipping</p>
            <p className="mt-1 text-[12.5px] text-muted">A title and a kind are enough. Add the rest when you have it.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Label>
                Kind
                <Select value={fKind} onValueChange={setFKind}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {kinds.map((k) => (
                      <SelectItem key={k.key} value={k.key}>
                        {k.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Label>
              <Label className="sm:col-span-2">
                Title
                <Input required maxLength={200} value={fTitle} onChange={(e) => setFTitle(e.target.value)} placeholder="What the item says" />
              </Label>
              <Label>
                Client
                <Select value={fClient} onValueChange={setFClient}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No client</SelectItem>
                    {clients.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Label>
              <Label>
                Outlet or programme
                <Input maxLength={120} value={fOutlet} onChange={(e) => setFOutlet(e.target.value)} />
              </Label>
              <Label>
                Date
                <Input type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} />
              </Label>
              <Label>
                Sentiment
                <Select value={fSentiment} onValueChange={setFSentiment}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SENTIMENTS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s === 'none' ? 'Not set' : s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Label>
              <Label>
                Link
                <Input type="url" value={fUrl} onChange={(e) => setFUrl(e.target.value)} placeholder="https://" />
              </Label>
              <Label className="sm:col-span-2 xl:col-span-4">
                Notes
                <Input maxLength={500} value={fNotes} onChange={(e) => setFNotes(e.target.value)} />
              </Label>
            </div>
            {formError && (
              <p role="alert" className="mt-3 rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">
                {formError}
              </p>
            )}
            <Button type="submit" size="lg" className="mt-3" disabled={busy}>
              {busy ? 'Saving…' : 'Save clipping'}
            </Button>
          </form>
        </Card>
      )}

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Clippings" value={stats ? number(stats.total) : '—'} note="With the filters above" />
        <StatCard label="Tone" value={stats ? `${number(positive)} / ${number(negative)}` : '—'} note="Positive / negative, set by a person" />
        <StatCard label="With a case" value={rows.length ? number(withCase) : '—'} note="Opened for verification" />
        <StatCard
          label="Entered audience"
          value={stats && stats.withAudience ? number(stats.enteredAudience) : '—'}
          note="Adds up reach with overlap, so it is a ceiling"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <Label className="w-[160px]">
          Kind
          <Select value={kind} onValueChange={setKind}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All kinds</SelectItem>
              {kinds.map((k) => (
                <SelectItem key={k.key} value={k.key}>
                  {k.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Label>
        <Label className="w-[190px]">
          Client
          <Select value={client} onValueChange={setClient}>
            <SelectTrigger>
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
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            setQuery(typed.trim())
          }}
        >
          <Label>
            Search
            <Input className="min-w-[220px]" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Title, outlet or note" />
          </Label>
          <Button type="submit" variant="secondary" size="lg">
            <Search className="size-3.5" aria-hidden /> Find
          </Button>
        </form>
        {query && (
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={() => {
              setTyped('')
              setQuery('')
            }}
          >
            Clear the search
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-[13.5px] text-danger">
          {error}
        </p>
      )}

      {!loading && !rows.length && !error && (
        <Card className="mt-4 p-6 text-center">
          <p className="text-[14.5px] text-fg">No clippings here yet.</p>
          <p className="mt-1 text-[13px] text-muted">
            {kind !== 'all' || client !== 'all' || query
              ? 'No item matches these filters. Change them, or clear them.'
              : 'Press "Add a clipping" to keep the first item.'}
          </p>
        </Card>
      )}

      <ul className="mt-4 grid gap-2">
        {rows.map((c) => (
          <li key={c.id}>
            <Card className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{label[c.kind] ?? c.kind}</Badge>
                    {c.sentiment && <Badge variant={toneVariant[c.sentiment] ?? 'default'}>{c.sentiment}</Badge>}
                    {c.caseStatus && <Badge variant="positive">Case: {c.caseStatus}</Badge>}
                  </div>
                  <h2 className="mt-1.5 text-[15px] font-medium leading-snug text-fg">{c.title}</h2>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {[c.outlet || c.programme, when(c.airedAt), c.clientName, c.campaignName].filter(Boolean).join(' · ')}
                  </p>
                  {c.notes && <p className="mt-1.5 text-[13px] text-muted">{c.notes}</p>}
                </div>
                {c.url && (
                  <Button asChild variant="secondary" size="sm">
                    <a href={c.url} target="_blank" rel="noreferrer">
                      Open <ExternalLink className="size-3.5" aria-hidden />
                    </a>
                  </Button>
                )}
              </div>
              {c.audienceFigure !== null && (
                <p className="mt-2 text-[12px] text-faint">
                  Audience {number(c.audienceFigure)}
                  {c.audienceSource ? ` · source: ${c.audienceSource}` : ''}
                </p>
              )}
            </Card>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-[12px] text-faint">
        Audience figures are typed by your team, so the total is a ceiling, not a count of people. Sentiment is a person's call. Source: /api/clippings
      </p>
    </section>
  )
}
