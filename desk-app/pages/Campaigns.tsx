import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { RefreshCw } from 'lucide-react'

import { ApiError, get, post } from '../lib/api'
import { StatCard } from '../components/StatCard'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'

/* Campaigns, on the commintelligence Functions:
     GET  /api/campaigns[?status=&clientId=]   this organisation's campaign folders
     POST /api/campaigns                       open one
   A campaign holds work for a client: its tasks, notes and approvals. */

type Campaign = {
  id: string
  name: string
  description: string | null
  status: string
  clientName: string | null
  startsOn: string | null
  endsOn: string | null
  goal: string | null
  openTasks: number
  pendingApprovals: number
}

type ClientLite = { id: string; name: string }

const STATUSES = [
  { key: 'all', label: 'All states' },
  { key: 'planning', label: 'Planning' },
  { key: 'active', label: 'Active' },
  { key: 'closed', label: 'Closed' },
] as const

const statusVariant: Record<string, 'positive' | 'default' | 'muted'> = {
  planning: 'default',
  active: 'positive',
  closed: 'muted',
}

const number = (n: number) => n.toLocaleString('en-MY')

const range = (a: string | null, b: string | null) => {
  if (!a && !b) return 'No dates'
  return `${a ? a.slice(0, 10) : 'open'} → ${b ? b.slice(0, 10) : 'open'}`
}

export function Campaigns() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [clients, setClients] = useState<ClientLite[]>([])
  const [status, setStatus] = useState('all')
  const [client, setClient] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [open, setOpen] = useState(false)
  const [fName, setFName] = useState('')
  const [fClient, setFClient] = useState('none')
  const [fStatus, setFStatus] = useState('planning')
  const [fStart, setFStart] = useState('')
  const [fEnd, setFEnd] = useState('')
  const [fGoal, setFGoal] = useState('')
  const [fChannels, setFChannels] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    const params = new URLSearchParams()
    if (status !== 'all') params.set('status', status)
    if (client !== 'all') params.set('clientId', client)
    const qs = params.toString()
    get<{ campaigns: Campaign[] }>(`/api/campaigns${qs ? `?${qs}` : ''}`)
      .then((d) => setCampaigns(d.campaigns ?? []))
      .catch((err: unknown) => setError(err instanceof ApiError ? err.message : 'Could not load the campaigns.'))
      .finally(() => setLoading(false))
  }, [status, client])

  useEffect(load, [load])

  useEffect(() => {
    get<{ clients: ClientLite[] }>('/api/clients')
      .then((d) => setClients(d.clients ?? []))
      .catch(() => setClients([]))
  }, [])

  const create = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setFormError('')
    try {
      await post('/api/campaigns', {
        name: fName,
        clientId: fClient === 'none' ? undefined : fClient,
        status: fStatus,
        startsOn: fStart || undefined,
        endsOn: fEnd || undefined,
        goal: fGoal || undefined,
        channels: fChannels || undefined,
      })
      setFName('')
      setFStart('')
      setFEnd('')
      setFGoal('')
      setFChannels('')
      setOpen(false)
      load()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not open the campaign.')
    } finally {
      setBusy(false)
    }
  }

  const active = campaigns.filter((c) => c.status === 'active').length
  const openTasks = campaigns.reduce((n, c) => n + (c.openTasks || 0), 0)
  const waiting = campaigns.reduce((n, c) => n + (c.pendingApprovals || 0), 0)

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-medium tracking-[-0.02em] text-fg">Campaigns</h1>
          <p className="mt-1 text-[14px] text-muted">The work your team runs for each client, and what is still open.</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" onClick={() => setOpen((v) => !v)}>
            {open ? 'Close the form' : 'New campaign'}
          </Button>
          <Button type="button" variant="outline" onClick={load}>
            <RefreshCw className={loading ? 'size-3.5 animate-spin' : 'size-3.5'} aria-hidden /> Refresh
          </Button>
        </div>
      </div>

      {open && (
        <Card className="mt-4 p-4">
          <form onSubmit={create}>
            <p className="text-[14.5px] font-medium text-fg">New campaign</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Label className="xl:col-span-2">
                Name
                <Input required maxLength={120} value={fName} onChange={(e) => setFName(e.target.value)} placeholder="What this work is called" />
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
                State
                <Select value={fStatus} onValueChange={setFStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.filter((s) => s.key !== 'all').map((s) => (
                      <SelectItem key={s.key} value={s.key}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Label>
              <Label>
                Starts
                <Input type="date" value={fStart} onChange={(e) => setFStart(e.target.value)} />
              </Label>
              <Label>
                Ends
                <Input type="date" value={fEnd} onChange={(e) => setFEnd(e.target.value)} />
              </Label>
              <Label className="xl:col-span-2">
                Goal
                <Input maxLength={500} value={fGoal} onChange={(e) => setFGoal(e.target.value)} />
              </Label>
              <Label>
                Channels
                <Input maxLength={300} value={fChannels} onChange={(e) => setFChannels(e.target.value)} placeholder="News, radio, social" />
              </Label>
            </div>
            {formError && (
              <p role="alert" className="mt-3 rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">
                {formError}
              </p>
            )}
            <Button type="submit" size="lg" className="mt-3" disabled={busy}>
              {busy ? 'Saving…' : 'Open the campaign'}
            </Button>
          </form>
        </Card>
      )}

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Campaigns" value={loading && !campaigns.length ? '—' : number(campaigns.length)} note="With the filters above" />
        <StatCard label="Active" value={loading && !campaigns.length ? '—' : number(active)} note="Running now" />
        <StatCard label="Open tasks" value={loading && !campaigns.length ? '—' : number(openTasks)} note="Not done yet" />
        <StatCard label="Approvals waiting" value={loading && !campaigns.length ? '—' : number(waiting)} note="A person must decide" />
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <Label className="w-[160px]">
          State
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s.key} value={s.key}>
                  {s.label}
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
        <Button asChild variant="secondary" size="lg">
          <a href={`/api/campaigns?format=csv${status !== 'all' ? `&status=${status}` : ''}${client !== 'all' ? `&clientId=${client}` : ''}`}>
            Download as CSV
          </a>
        </Button>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-[13.5px] text-danger">
          {error}
        </p>
      )}

      {!loading && !campaigns.length && !error && (
        <Card className="mt-4 p-6 text-center">
          <p className="text-[14.5px] text-fg">No campaigns yet.</p>
          <p className="mt-1 text-[13px] text-muted">Press "New campaign" to open the first one.</p>
        </Card>
      )}

      {campaigns.length > 0 && (
        <div className="mt-4">
          <Table>
            <TableCaption className="sr-only">Campaigns, with the work still open in each</TableCaption>
            <TableHeader>
              <TableRow className="border-0">
                <TableHead>Campaign</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead className="text-right">Open tasks</TableHead>
                <TableHead className="text-right">Approvals</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <p className="text-fg">{c.name}</p>
                    {(c.goal || c.description) && <p className="mt-0.5 text-[12.5px] text-muted">{c.goal || c.description}</p>}
                  </TableCell>
                  <TableCell className="text-muted">{c.clientName || '—'}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[c.status] ?? 'default'}>{c.status}</Badge>
                  </TableCell>
                  <TableCell className="text-[12.5px] text-muted">{range(c.startsOn, c.endsOn)}</TableCell>
                  <TableCell className="text-right text-muted">{c.openTasks || 0}</TableCell>
                  <TableCell className="text-right text-muted">{c.pendingApprovals || 0}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <p className="mt-4 text-[12px] text-faint">
        Tasks and notes on a campaign are kept in the full app. This screen shows the state of each campaign. Source: /api/campaigns
      </p>
    </section>
  )
}
