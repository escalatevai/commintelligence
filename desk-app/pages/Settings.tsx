import { Save, TimerReset } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, del, put } from '../lib/api'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { ErrorNote, LoadingRows, PageHead } from '../components/Bits'
import { useLoad } from '../lib/useLoad'

/* Settings: custom retention rules (GET/PUT/DELETE /api/retention). */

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
    <Card className="mt-5 p-5">
      <h2 className="flex items-center gap-2 text-[15px] font-medium text-fg">
        <TimerReset className="size-4 text-brand-text" aria-hidden />
        Retention rules
      </h2>
      <p className="mt-1 text-[13px] leading-relaxed text-muted">
        How long this workspace keeps each kind of record. Changes apply from the next daily cleanup.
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
  return (
    <section>
      <PageHead title="Settings" sub="Retention rules for this workspace." />
      <RetentionCard />
    </section>
  )
}
