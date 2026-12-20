import { CalendarDays, ChevronLeft, ChevronRight, Plus, RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, post } from '../lib/api'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { EmptyNote, ErrorNote, LoadingRows, PageHead } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Content Calendar: planned posts by date (GET, POST /api/content-plan).
   Plan and draft only: nothing is posted from here. */

type PlanItem = {
  id: string
  title: string
  channel: string
  plannedOn: string
  status: string
  owner?: string | null
  caption?: string | null
  notes?: string | null
  campaignId?: string | null
  clientId?: string | null
}

const CHANNELS = ['facebook', 'instagram', 'tiktok', 'x', 'linkedin', 'youtube', 'whatsapp', 'press', 'email', 'other']
const STATUSES = ['idea', 'drafting', 'ready', 'posted']
const statusVariant = (s: string): 'positive' | 'warning' | 'default' | 'outline' =>
  s === 'posted' ? 'positive' : s === 'ready' ? 'warning' : s === 'drafting' ? 'default' : 'outline'

const monthLabel = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-MY', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const shiftMonth = (m: string, n: number) => {
  const [y, mo] = m.split('-').map(Number)
  const d = new Date(Date.UTC(y, mo - 1 + n, 1))
  return d.toISOString().slice(0, 7)
}
const lastDay = (m: string) => {
  const [y, mo] = m.split('-').map(Number)
  return new Date(Date.UTC(y, mo, 0)).toISOString().slice(0, 10)
}

export function Calendar() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const from = `${month}-01`
  const to = lastDay(month)
  const { data, error, loading, reload } = useLoad<{ items: PlanItem[] }>(`/api/content-plan?from=${from}&to=${to}`)
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [plannedOn, setPlannedOn] = useState(from)
  const [channel, setChannel] = useState('linkedin')
  const [status, setStatus] = useState('idea')
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState('')

  const items = data?.items ?? []
  const byDay = useMemo(() => {
    const map = new Map<string, PlanItem[]>()
    for (const it of items) {
      const list = map.get(it.plannedOn) ?? []
      list.push(it)
      map.set(it.plannedOn, list)
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [items])

  const changeMonth = (m: string) => {
    setMonth(m)
    setPlannedOn(m === month ? plannedOn : `${m}-01`)
  }

  const create = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setSaveError('')
    try {
      await post('/api/content-plan', { title, plannedOn, channel, status })
      setTitle('')
      setOpen(false)
      reload()
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not save the plan item.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <PageHead title="Content Calendar" sub="Planned posts by date, channel and status. Plan and draft only: nothing is posted from the desk.">
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="icon" aria-label="Previous month" onClick={() => changeMonth(shiftMonth(month, -1))}>
            <ChevronLeft className="size-4" aria-hidden />
          </Button>
          <span className="min-w-[140px] text-center text-[14px] text-fg">{monthLabel(month)}</span>
          <Button type="button" variant="ghost" size="icon" aria-label="Next month" onClick={() => changeMonth(shiftMonth(month, 1))}>
            <ChevronRight className="size-4" aria-hidden />
          </Button>
        </div>
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
        <Button type="button" onClick={() => setOpen((v) => !v)}>
          <Plus className="size-4" aria-hidden />
          New item
        </Button>
      </PageHead>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Planned items" value={data ? items.length : '—'} note={monthLabel(month)} />
        {STATUSES.map((st) => (
          <StatCard key={st} label={st} value={data ? items.filter((i) => i.status === st).length : '—'} note="Items with this status" />
        ))}
      </div>

      {open && (
        <form onSubmit={create} className="mt-4 rounded-card border border-line bg-surface p-4">
          <h2 className="text-[15px] font-medium text-fg">New plan item</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="flex flex-col gap-1.5 text-[13px] text-muted xl:col-span-2">
              Title
              <Input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} placeholder="Post topic or working title" />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Date
              <Input type="date" value={plannedOn} onChange={(e) => setPlannedOn(e.target.value)} required />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Channel
              <Select value={channel} onValueChange={setChannel}>
                <SelectTrigger aria-label="Channel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHANNELS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Status
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger aria-label="Status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          </div>
          {plannedOn < from || plannedOn > to ? <p className="mt-2 text-[12.5px] text-warning">This date is outside the month on screen. The item still saves; switch month to see it.</p> : null}
          <ErrorNote message={saveError} />
          <div className="mt-3 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !title.trim()}>
              {busy ? 'Saving…' : 'Add to calendar'}
            </Button>
          </div>
          <p className="mt-2 text-[12px] text-faint">Link a client, campaign, owner, caption and notes in the full app.</p>
        </form>
      )}

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows />}

      {!loading && !error && data && items.length === 0 && (
        <EmptyNote icon={CalendarDays} title={`No planned content for ${monthLabel(month)}.`} text="Add an item, or move to another month. Campaigns and client links are set in the full app." />
      )}

      {byDay.length > 0 && (
        <div className="mt-5 grid gap-4">
          {byDay.map(([d, list]) => (
            <div key={d}>
              <h2 className="text-[12px] uppercase tracking-[0.08em] text-faint">
                {new Date(`${d}T00:00:00Z`).toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}
              </h2>
              <div className="mt-2 grid gap-2">
                {list.map((it) => (
                  <Card key={it.id} className="flex flex-wrap items-start justify-between gap-3 p-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-[14.5px] text-fg">{it.title}</p>
                      {it.notes && <p className="mt-1 line-clamp-2 text-[12.5px] text-muted">{it.notes}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Badge variant="outline">{it.channel}</Badge>
                      <Badge variant={statusVariant(it.status)}>{it.status}</Badge>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
