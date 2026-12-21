import { CalendarClock, Loader2, Pause, Play, RefreshCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, del, patch, post } from '../lib/api'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { EmptyNote, ErrorNote, LoadingRows, PageHead, when } from '../components/Bits'
import { useLoad } from '../lib/useLoad'

/* Re-checks: watch a public web page on a schedule and record when its text
   changes. GET/POST/PATCH/DELETE /api/rechecks; the scheduler runs due
   re-checks and sends the recheck.changed webhook event. */

type Recheck = {
  id: string
  url: string
  label: string | null
  intervalHours: number
  active: boolean
  nextAt: number
  lastRunAt: number | null
  lastStatus: string | null
  lastChanged: boolean
  lastNote: string | null
  title: string | null
  createdAt: number
}
type List = { rechecks: Recheck[]; limit: number }

export function Rechecks() {
  const list = useLoad<List>('/api/rechecks')
  const [url, setUrl] = useState('')
  const [label, setLabel] = useState('')
  const [interval, setInterval] = useState('24')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const rows = list.data?.rechecks ?? []

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key)
    setError('')
    try {
      await fn()
      list.reload()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the desk.')
    } finally {
      setBusy('')
    }
  }

  const create = async (e: FormEvent) => {
    e.preventDefault()
    await run('new', () => post('/api/rechecks', { url, label, intervalHours: Number(interval) }))
    setUrl('')
    setLabel('')
  }

  return (
    <section>
      <PageHead title="Scheduled Re-checks" sub="Watch a public web page and get a signal when its text changes. A change is a lead to check, not proof of anything.">
        <Button type="button" variant="outline" onClick={list.reload}>
          <RefreshCw className={list.loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <form onSubmit={create} className="mt-5 rounded-card border border-line bg-surface p-4">
        <h2 className="flex items-center gap-2 text-[15px] font-medium text-fg">
          <CalendarClock className="size-4 text-brand-text" aria-hidden />
          Add a re-check
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[2fr_1fr_120px_auto]">
          <label className="flex flex-col gap-1.5 text-[13px] text-muted">
            Page address
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/page" required maxLength={500} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] text-muted">
            Label (optional)
            <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Example: Ministry notice" maxLength={80} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] text-muted">
            Every (hours)
            <Input type="number" min={1} max={720} value={interval} onChange={(e) => setInterval(e.target.value)} required />
          </label>
          <div className="flex items-end">
            <Button type="submit" disabled={busy === 'new' || !url} className="w-full">
              {busy === 'new' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              Watch
            </Button>
          </div>
        </div>
        <p className="mt-2 text-[12px] text-faint">The first read saves the starting point. Later runs mark the page changed when its text differs. Up to {list.data?.limit ?? 20} re-checks.</p>
      </form>

      <ErrorNote message={error || list.error} />
      {list.loading && !list.data && <LoadingRows />}

      {!list.loading && !list.error && list.data && rows.length === 0 && (
        <EmptyNote icon={CalendarClock} title="No re-checks yet." text="Add a page address to watch it on a schedule." />
      )}

      {rows.length > 0 && (
        <div className="mt-4 grid gap-2">
          {rows.map((r) => (
            <Card key={r.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[14.5px] font-medium text-fg">{r.label || r.url}</p>
                  <p className="mt-0.5 truncate text-[12.5px] text-muted">{r.url}</p>
                  <p className="mt-1 text-[12px] text-faint">
                    {[r.title, `every ${r.intervalHours} h`, r.lastRunAt ? `last run ${when(r.lastRunAt)}` : 'not run yet', r.active ? `next ${when(r.nextAt)}` : 'paused'].filter(Boolean).join(' · ')}
                  </p>
                  {r.lastNote && <p className="mt-1.5 text-[13px] text-muted">{r.lastNote}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {r.lastStatus === 'error' && <Badge variant="negative">Last run failed</Badge>}
                  {r.lastChanged && <Badge variant="warning">Changed</Badge>}
                  {!r.active && <Badge variant="muted">Paused</Badge>}
                  <Button type="button" variant="ghost" size="sm" disabled={busy === r.id} onClick={() => run(r.id, () => post(`/api/rechecks?id=${encodeURIComponent(r.id)}`))} title="Run now">
                    {busy === r.id ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
                    Run
                  </Button>
                  <Button type="button" variant="ghost" size="sm" disabled={busy === 't' + r.id} onClick={() => run('t' + r.id, () => patch(`/api/rechecks?id=${encodeURIComponent(r.id)}`, { active: !r.active }))}>
                    {r.active ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
                    {r.active ? 'Pause' : 'Resume'}
                  </Button>
                  <Button type="button" variant="ghost" size="sm" disabled={busy === 'd' + r.id} onClick={() => run('d' + r.id, () => del(`/api/rechecks?id=${encodeURIComponent(r.id)}`))}>
                    <Trash2 className="size-4" aria-hidden />
                    Remove
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}
