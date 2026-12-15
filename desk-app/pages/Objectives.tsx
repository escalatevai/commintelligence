import { Plus, RefreshCw, Target } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, post } from '../lib/api'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { ClientSelect, EmptyNote, ErrorNote, LoadingRows, PageHead } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Objectives: a target on a coverage metric (GET, POST /api/objectives).
   Each row shows the measured value and whether it meets the target. The
   evaluation chain and the report live on the Reports screen. */

type Objective = {
  id: string
  name: string
  metric: string
  comparator: string
  target: number
  sector?: string | null
  audience?: string | null
  days: number
  client_name?: string | null
  value?: number | null
  current?: number | null
  measured?: number | null
  status?: string | null
  met?: boolean | null
}

const METRICS: Record<string, string> = {
  volume: 'Coverage volume (articles)',
  positive_share: 'Positive share (%)',
  negative_share: 'Negative share (%)',
  net_sentiment: 'Net sentiment (-100 to +100)',
  share_of_voice: 'Share of voice (%)',
  fused_sentiment: 'Combined net sentiment, news + WhatsApp',
}

export function Objectives() {
  const [clientId, setClientId] = useState('all')
  const { data, error, loading, reload } = useLoad<{ objectives: Objective[] }>(`/api/objectives${clientId === 'all' ? '' : `?clientId=${clientId}`}`)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [metric, setMetric] = useState('volume')
  const [comparator, setComparator] = useState('atleast')
  const [target, setTarget] = useState('')
  const [days, setDays] = useState('30')
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState('')

  const objectives = data?.objectives ?? []
  const met = objectives.filter((o) => o.met === true || o.status === 'met' || o.status === 'Met').length

  const create = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setSaveError('')
    try {
      await post('/api/objectives', {
        name,
        metric,
        comparator,
        target: Number(target),
        days: Number(days),
        ...(clientId === 'all' ? {} : { clientId }),
      })
      setName('')
      setTarget('')
      setOpen(false)
      reload()
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not save the objective.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <PageHead title="Objectives & Report" sub="Set a target on a coverage measure and see if the coverage meets it. Coverage figures are outputs: pair them with outcomes in Outcomes & Impact for a full AMEC chain.">
        <ClientSelect value={clientId} onChange={setClientId} allowAll allLabel="All coverage" />
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
        <Button type="button" onClick={() => setOpen((v) => !v)}>
          <Plus className="size-4" aria-hidden />
          New objective
        </Button>
      </PageHead>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <StatCard label="Objectives" value={data ? objectives.length : '—'} note={clientId === 'all' ? 'All stored coverage' : 'For the chosen client'} />
        <StatCard label="Met" value={data ? met : '—'} note="Targets met now" />
        <StatCard label="Not met" value={data ? objectives.length - met : '—'} note="Targets to watch" />
      </div>

      {open && (
        <form onSubmit={create} className="mt-4 rounded-card border border-line bg-surface p-4">
          <h2 className="text-[15px] font-medium text-fg">New objective</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <label className="flex flex-col gap-1.5 text-[13px] text-muted xl:col-span-2">
              Name
              <Input value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} placeholder="Positive share above 60%" />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted xl:col-span-2">
              Metric
              <Select value={metric} onValueChange={setMetric}>
                <SelectTrigger aria-label="Metric">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(METRICS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Rule
              <Select value={comparator} onValueChange={setComparator}>
                <SelectTrigger aria-label="Rule">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="atleast">At least</SelectItem>
                  <SelectItem value="atmost">At most</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Target
              <Input value={target} onChange={(e) => setTarget(e.target.value)} required type="number" step="any" placeholder="60" />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Window (days)
              <Input value={days} onChange={(e) => setDays(e.target.value)} required type="number" min={1} max={3650} />
            </label>
          </div>
          <ErrorNote message={saveError} />
          <div className="mt-3 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !name.trim() || !target}>
              {busy ? 'Saving…' : 'Create objective'}
            </Button>
          </div>
          <p className="mt-2 text-[12px] text-faint">Owners create objectives. A client objective needs a watchlist so there is coverage to measure.</p>
        </form>
      )}

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows />}

      {!loading && !error && data && objectives.length === 0 && (
        <EmptyNote icon={Target} title="No objectives yet." text="Create an objective to turn coverage into a result you can check. For business outcomes, use Outcomes & Impact." />
      )}

      {objectives.length > 0 && (
        <div className="mt-4 grid gap-2">
          {objectives.map((o) => {
            const val = o.value ?? o.current ?? o.measured ?? null
            const ok = o.met === true || o.status === 'met' || o.status === 'Met'
            const bad = o.met === false || o.status === 'not_met' || o.status === 'Not met'
            return (
              <Card key={o.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[15px] font-medium text-fg">{o.name}</h2>
                    <p className="mt-1 text-[12.5px] text-muted">
                      {[METRICS[o.metric] ?? o.metric, `${o.comparator === 'atmost' ? 'at most' : 'at least'} ${o.target}`, `last ${o.days} days`, o.client_name ?? 'All coverage'].join(' · ')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[20px] font-medium leading-none text-fg">{val === null ? '—' : val}</p>
                    <p className="mt-1 text-[11.5px] text-faint">measured</p>
                  </div>
                  {ok ? <Badge variant="positive">Met</Badge> : bad ? <Badge variant="negative">Not met</Badge> : <Badge variant="outline">{o.status ? String(o.status).replace(/_/g, ' ') : 'Open'}</Badge>}
                </div>
              </Card>
            )
          })}
        </div>
      )}
      <p className="mt-3 text-[12.5px] text-faint">
        The full report, with the seven-stage evaluation chain, is on the Reports screen. Coverage and mentions are outputs, not outcomes.
      </p>
    </section>
  )
}
