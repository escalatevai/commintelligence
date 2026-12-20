import { Activity, Plus, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, post } from '../lib/api'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { ClientSelect, EmptyNote, ErrorNote, LoadingRows, PageHead, when } from '../components/Bits'
import { useLoad } from '../lib/useLoad'

/* Outcomes & Impact: indicators by AMEC stage (GET, POST /api/indicators).
   Each indicator holds a latest value and a short history. Values are
   entered by a person; the platform does not invent them. */

type Indicator = {
  id: string
  stage: string
  name: string
  unit?: string | null
  comparator?: string | null
  target?: number | null
  latestValue?: number | null
  value?: number | null
  latestAt?: number | null
  measuredAt?: number | null
  status?: string | null
  history?: { value: number; measuredAt?: number; recordedAt?: number; at?: number }[]
}

type IndicatorData = {
  indicators: Indicator[]
  stages: { key: string; label: string }[]
  canDelete: boolean
}

export function Indicators() {
  const [clientId, setClientId] = useState('all')
  const q = clientId === 'all' ? '' : `?clientId=${clientId}`
  const { data, error, loading, reload } = useLoad<IndicatorData>(`/api/indicators${q}`)
  const [open, setOpen] = useState(false)
  const [stage, setStage] = useState('outcome')
  const [name, setName] = useState('')
  const [unit, setUnit] = useState('')
  const [target, setTarget] = useState('')
  const [comparator, setComparator] = useState('atleast')
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saved, setSaved] = useState('')

  const indicators = data?.indicators ?? []
  const stages = data?.stages ?? [
    { key: 'input', label: 'Inputs' },
    { key: 'activity', label: 'Activities' },
    { key: 'outtake', label: 'Out-takes' },
    { key: 'outcome', label: 'Outcomes' },
    { key: 'impact', label: 'Organisational impact' },
  ]

  const add = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setSaveError('')
    setSaved('')
    try {
      await post('/api/indicators', {
        stage,
        name,
        unit: unit || undefined,
        ...(target !== '' ? { comparator, target: Number(target) } : {}),
        ...(clientId === 'all' ? {} : { clientId }),
      })
      setName('')
      setUnit('')
      setTarget('')
      setOpen(false)
      setSaved('Indicator added.')
      reload()
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not save the indicator.')
    } finally {
      setBusy(false)
    }
  }

  const seed = async (i: Indicator) => {
    const v = window.prompt(`Enter the latest value for "${i.name}"${i.unit ? ` (${i.unit})` : ''}:`)
    if (v === null || v.trim() === '') return
    const num = Number(v)
    if (!Number.isFinite(num)) return
    try {
      const date = new Date().toISOString().slice(0, 10)
      await post('/api/indicator-values', { indicatorId: i.id, value: num, date })
      setSaved(`Value saved for "${i.name}" on ${date}.`)
      reload()
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not save the value.')
    }
  }

  const clearSaved = () => setSaved('')

  return (
    <section>
      <PageHead title="Outcomes & Impact" sub="Indicators by AMEC stage: what you put in, what you did, what people took out, and what changed for the organisation. Enter the real figures you have.">
        <ClientSelect value={clientId} onChange={(v) => { setClientId(v); clearSaved() }} allowAll allLabel="Organisation level" />
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
        <Button type="button" onClick={() => setOpen((v) => !v)}>
          <Plus className="size-4" aria-hidden />
          New indicator
        </Button>
      </PageHead>

      {saved && <p className="mt-4 rounded-card border border-brand/30 bg-brand/10 px-4 py-2.5 text-[13.5px] text-brand-text">{saved}</p>}

      {open && (
        <form onSubmit={add} className="mt-4 rounded-card border border-line bg-surface p-4">
          <h2 className="text-[15px] font-medium text-fg">New indicator</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Stage
              <Select value={stage} onValueChange={setStage}>
                <SelectTrigger aria-label="Stage">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {stages.map((s) => (
                    <SelectItem key={s.key} value={s.key}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted xl:col-span-2">
              Name
              <Input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} placeholder="Enquiries from the campaign landing page" />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Unit
              <Input value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={20} placeholder="count, %, RM" />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Target (optional)
              <Input value={target} onChange={(e) => setTarget(e.target.value)} type="number" step="any" placeholder="500" />
            </label>
          </div>
          {target !== '' && !Number.isNaN(Number(target)) && (
            <label className="mt-3 flex items-center gap-2 text-[13px] text-muted">
              Rule
              <Select value={comparator} onValueChange={setComparator}>
                <SelectTrigger className="w-[130px]" aria-label="Target rule">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="atleast">At least</SelectItem>
                  <SelectItem value="atmost">At most</SelectItem>
                </SelectContent>
              </Select>
            </label>
          )}
          <ErrorNote message={saveError} />
          <div className="mt-3 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !name.trim()}>
              {busy ? 'Saving…' : 'Add indicator'}
            </Button>
          </div>
        </form>
      )}

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows />}

      {!loading && !error && data && indicators.length === 0 && (
        <EmptyNote icon={Activity} title="No indicators yet." text="Start with one outcome indicator, such as enquiries or sign-ups. Enter a value whenever you have a real figure and note where it came from in the full app." />
      )}

      {stages.map((s) => {
        const rows = indicators.filter((i) => i.stage === s.key)
        if (!rows.length) return null
        return (
          <div key={s.key} className="mt-5">
            <h2 className="text-[12px] uppercase tracking-[0.08em] text-faint">
              {s.label} · {rows.length}
            </h2>
            <div className="mt-2 grid gap-2">
              {rows.map((i) => {
                const latest = i.latestValue ?? i.value ?? i.history?.at(-1)?.value ?? null
                return (
                  <Card key={i.id} className="flex flex-wrap items-start gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-[14.5px] text-fg">{i.name}</p>
                      <p className="mt-1 text-[12.5px] text-muted">
                        {i.target != null ? `Target: ${i.comparator === 'atmost' ? 'at most' : 'at least'} ${i.target}${i.unit ? ` ${i.unit}` : ''}` : 'No target set'}
                        {i.latestAt || i.measuredAt ? ` · last value ${when(i.latestAt ?? i.measuredAt)}` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[20px] font-medium leading-none text-fg">{latest === null ? '—' : `${latest}${i.unit ? ` ${i.unit}` : ''}`}</p>
                      <p className="mt-1 text-[11.5px] text-faint">latest value</p>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={() => seed(i)}>
                      Add value
                    </Button>
                  </Card>
                )
              })}
            </div>
          </div>
        )
      })}
      {data && indicators.length > 0 && <p className="mt-3 text-[12px] text-faint">Enter only real figures. Add the source of each figure in the full app.</p>}
    </section>
  )
}
