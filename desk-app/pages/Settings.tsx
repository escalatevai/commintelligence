import { Building2, RefreshCw, Save, TimerReset } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, del, get, put } from '../lib/api'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { ErrorNote, LoadingRows, PageHead, day } from '../components/Bits'
import { useLoad } from '../lib/useLoad'

/* Settings: the organisation's name, plan and your role (GET /api/org), and
   custom retention rules (GET/PUT/DELETE /api/retention). */

type Org = { id: string; name: string; plan: string | null; trialEndsAt?: number | null; role: string }
type Retention = {
  defaults: { auditDays: number; visionDays: number; webhookDays: number }
  limits: { auditDays: [number, number]; visionDays: [number, number]; webhookDays: [number, number] }
  current: { auditDays: number; visionDays: number; webhookDays: number; custom: boolean }
}

function RetentionCard() {
  const r = useLoad<Retention>('/api/retention')
  const [audit, setAudit] = useState('')
  const [vision, setVision] = useState('')
  const [webhook, setWebhook] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')

  useEffect(() => {
    if (!r.data) return
    setAudit(String(r.data.current.auditDays))
    setVision(String(r.data.current.visionDays))
    setWebhook(String(r.data.current.webhookDays))
  }, [r.data])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setSaved('')
    try {
      await put('/api/retention', { auditDays: Number(audit), visionDays: Number(vision), webhookDays: Number(webhook) })
      setSaved('Retention rules saved. They apply from the next daily cleanup.')
      r.reload()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the rules.')
    } finally {
      setBusy(false)
    }
  }

  const reset = async () => {
    setBusy(true)
    setError('')
    setSaved('')
    try {
      await del('/api/retention')
      setSaved('Back to the platform defaults.')
      r.reload()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reset the rules.')
    } finally {
      setBusy(false)
    }
  }

  const d = r.data
  return (
    <Card className="mt-3 p-5">
      <h2 className="flex items-center gap-2 text-[15px] font-medium text-fg">
        <TimerReset className="size-4 text-brand-text" aria-hidden />
        Retention rules
      </h2>
      <p className="mt-1 text-[13px] leading-relaxed text-muted">
        How long this organisation keeps each kind of record. Changes apply from the next daily cleanup. Owners only.
      </p>
      <ErrorNote message={error || r.error || ''} />
      {r.loading && !d && <LoadingRows count={1} />}
      {d && (
        <form onSubmit={save} className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <label className="flex flex-col gap-1.5 text-[13px] text-muted">
            Audit log (days)
            <Input type="number" min={d.limits.auditDays[0]} max={d.limits.auditDays[1]} value={audit} onChange={(e) => setAudit(e.target.value)} required />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] text-muted">
            Vision history (days)
            <Input type="number" min={d.limits.visionDays[0]} max={d.limits.visionDays[1]} value={vision} onChange={(e) => setVision(e.target.value)} required />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] text-muted">
            Webhook deliveries (days)
            <Input type="number" min={d.limits.webhookDays[0]} max={d.limits.webhookDays[1]} value={webhook} onChange={(e) => setWebhook(e.target.value)} required />
          </label>
          <div className="flex items-end gap-2">
            <Button type="submit" disabled={busy}>
              <Save className="size-4" aria-hidden />
              Save
            </Button>
          </div>
        </form>
      )}
      {d && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-faint">
          <Badge variant={d.current.custom ? 'positive' : 'outline'}>{d.current.custom ? 'Custom rules' : 'Platform defaults'}</Badge>
          <span>Defaults: audit {d.defaults.auditDays} days, vision {d.defaults.visionDays} days, webhooks {d.defaults.webhookDays} days.</span>
          {d.current.custom && (
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={reset}>
              Reset to defaults
            </Button>
          )}
        </div>
      )}
      {saved && <p className="mt-2 text-[13px] text-brand-text">{saved}</p>}
    </Card>
  )
}

export function Settings() {
  const { data, error, loading, reload } = useLoad<Org>('/api/org')
  const o = data

  return (
    <section>
      <PageHead title="Settings" sub="Your organisation on this workspace.">
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows count={2} />}

      {o && (
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <Card className="p-5">
            <div className="flex items-center gap-2 text-faint">
              <Building2 className="size-4" aria-hidden />
              <span className="text-[12px] uppercase tracking-[0.08em]">Organisation</span>
            </div>
            <h2 className="mt-2 text-[20px] font-medium text-fg">{o.name}</h2>
            <p className="mt-1 text-[13px] text-muted">Your role: {o.role}</p>
            <p className="mt-0.5 text-[12.5px] text-faint">Workspace ID: {o.id}</p>
          </Card>
          <Card className="p-5">
            <p className="text-[12px] uppercase tracking-[0.08em] text-faint">Plan</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-[20px] font-medium capitalize text-fg">{o.plan ?? 'Trial'}</span>
              {o.trialEndsAt ? <Badge variant="warning">Trial ends {day(o.trialEndsAt)}</Badge> : null}
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">Your plan sets the client limit, AI requests and data windows.</p>
          </Card>
        </div>
      )}

      <RetentionCard />
    </section>
  )
}
