import { Download, Loader2, Plug, RefreshCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, del, patch, post } from '../lib/api'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { EmptyNote, ErrorNote, LoadingRows, PageHead, when } from '../components/Bits'
import { useLoad } from '../lib/useLoad'

/* Integrations: signed webhooks (GET/POST/PATCH/DELETE /api/webhooks) and
   the audit log export for a SIEM (GET /api/siem?format=ndjson|cef).
   Webhook secrets are shown once, when the webhook is created. */

type Hook = { id: string; url: string; events: string[]; format: string; active: boolean; createdAt: number; lastDeliveryAt: number | null; lastStatus: string | null }
type Hooks = { webhooks: Hook[]; events: string[]; formats?: string[]; limit: number; ready: boolean; error?: string }

export function Integrations() {
  const hooks = useLoad<Hooks>('/api/webhooks')
  const [url, setUrl] = useState('')
  const [format, setFormat] = useState('json')
  const [events, setEvents] = useState<string[]>(['ai_detected'])
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [secret, setSecret] = useState('')
  const [notice, setNotice] = useState('')
  const [siemFormat, setSiemFormat] = useState('ndjson')

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key)
    setError('')
    try {
      await fn()
      hooks.reload()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the desk.')
    } finally {
      setBusy('')
    }
  }

  const toggleEvent = (name: string) => setEvents((cur) => (cur.includes(name) ? cur.filter((e) => e !== name) : [...cur, name]))

  const create = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSecret('')
    if (!events.length) {
      setError('Choose at least one event.')
      return
    }
    setBusy('new')
    try {
      const r = await post<{ secret?: string }>('/api/webhooks', { url, events, format })
      setSecret(r.secret ?? '')
      setUrl('')
      hooks.reload()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the desk.')
    } finally {
      setBusy('')
    }
  }

  const downloadSiem = async () => {
    setBusy('siem')
    setError('')
    setNotice('')
    try {
      const res = await fetch(`/api/siem?format=${siemFormat}&limit=2000`, { credentials: 'same-origin', headers: { 'X-Requested-With': 'fetch' } })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string }
        throw new ApiError(body.error ?? `Export failed (${res.status}).`, res.status)
      }
      const text = await res.text()
      const href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
      const a = document.createElement('a')
      a.href = href
      a.download = `prvail-audit.${siemFormat === 'cef' ? 'cef' : 'ndjson'}`
      a.click()
      URL.revokeObjectURL(href)
      setNotice(`Downloaded ${text ? text.trim().split('\n').length : 0} entries. For a pull integration, poll /api/siem?format=${siemFormat}&since=<last at>.`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the desk.')
    } finally {
      setBusy('')
    }
  }

  const data = hooks.data

  return (
    <section>
      <PageHead title="SIEM & Webhooks" sub="Send signed events to your own systems, and pull the audit log into a SIEM as NDJSON or CEF. Only organisation owners can change these.">
        <Button type="button" variant="outline" onClick={hooks.reload}>
          <RefreshCw className={hooks.loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <Card className="mt-5 p-5">
        <h2 className="flex items-center gap-2 text-[15px] font-medium text-fg">
          <Plug className="size-4 text-brand-text" aria-hidden />
          SIEM export
        </h2>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
          Your organisation&apos;s audit entries as one line each.{' '}
          <strong className="font-medium text-fg">NDJSON</strong> is JSON per line for a log collector.{' '}
          <strong className="font-medium text-fg">CEF</strong> is the Common Event Format that SIEM tools read.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1.5 text-[13px] text-muted">
            Format
            <select value={siemFormat} onChange={(e) => setSiemFormat(e.target.value)} className="h-10 rounded-control border border-line-strong bg-surface px-3 text-[14px] text-fg outline-none focus:border-brand focus:ring-2 focus:ring-brand/20">
              <option value="ndjson">NDJSON</option>
              <option value="cef">CEF</option>
            </select>
          </label>
          <Button type="button" variant="outline" disabled={busy === 'siem'} onClick={downloadSiem}>
            {busy === 'siem' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
            Download audit log
          </Button>
        </div>
        {notice && <p className="mt-2 text-[12.5px] text-muted">{notice}</p>}
      </Card>

      <ErrorNote message={error || hooks.error || data?.error || ''} />
      {hooks.loading && !data && <LoadingRows />}

      {data && !data.ready && (
        <div className="mt-4 rounded-card border border-amber/30 bg-amber/10 p-3 text-[13px] text-muted">
          Webhooks are not available yet: the platform has no encryption key set up for signing secrets.
        </div>
      )}

      {data && (
        <>
          <form onSubmit={create} className="mt-4 rounded-card border border-line bg-surface p-4">
            <h2 className="text-[15px] font-medium text-fg">Add a webhook</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-[2fr_140px_auto]">
              <label className="flex flex-col gap-1.5 text-[13px] text-muted">
                Address (https)
                <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://hooks.example.com/prvail" required maxLength={500} />
              </label>
              <label className="flex flex-col gap-1.5 text-[13px] text-muted">
                Body format
                <select value={format} onChange={(e) => setFormat(e.target.value)} className="h-10 rounded-control border border-line-strong bg-surface px-3 text-[14px] text-fg outline-none focus:border-brand focus:ring-2 focus:ring-brand/20">
                  <option value="json">JSON</option>
                  <option value="cef">CEF line</option>
                </select>
              </label>
              <div className="flex items-end">
                <Button type="submit" disabled={busy === 'new' || !url || !data.ready}>
                  {busy === 'new' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                  Add webhook
                </Button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
              {data.events.map((ev) => (
                <label key={ev} className="flex items-center gap-2 text-[13px] text-muted">
                  <input type="checkbox" checked={events.includes(ev)} onChange={() => toggleEvent(ev)} className="size-4 accent-[#1a73e8]" />
                  {ev}
                </label>
              ))}
            </div>
            {secret && (
              <div className="mt-3 rounded-card border border-brand/30 bg-brand/10 p-3">
                <p className="text-[13px] text-fg">Copy the signing secret now. It is not shown again.</p>
                <code className="mt-1 block break-all text-[12.5px] text-brand-text">{secret}</code>
              </div>
            )}
          </form>

          {data.webhooks.length === 0 ? (
            <EmptyNote icon={Plug} title="No webhooks yet." text="Add an address above to receive signed events." />
          ) : (
            <div className="mt-4 grid gap-2">
              {data.webhooks.map((h) => (
                <Card key={h.id} className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-medium text-fg">{h.url}</p>
                      <p className="mt-1 text-[12.5px] text-muted">{[h.format === 'cef' ? 'CEF lines' : 'JSON', h.events.join(', '), h.lastDeliveryAt ? `last delivery ${when(h.lastDeliveryAt)} (${h.lastStatus ?? 'unknown'})` : 'no deliveries yet'].join(' · ')}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!h.active && <Badge variant="muted">Off</Badge>}
                      <Button type="button" variant="ghost" size="sm" disabled={busy === h.id} onClick={() => run(h.id, () => post(`/api/webhooks?id=${encodeURIComponent(h.id)}&test=1`))}>
                        {busy === h.id ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                        Send test
                      </Button>
                      <Button type="button" variant="ghost" size="sm" disabled={busy === 't' + h.id} onClick={() => run('t' + h.id, () => patch(`/api/webhooks?id=${encodeURIComponent(h.id)}`, { active: !h.active }))}>
                        {h.active ? 'Turn off' : 'Turn on'}
                      </Button>
                      <Button type="button" variant="ghost" size="sm" disabled={busy === 'd' + h.id} onClick={() => run('d' + h.id, () => del(`/api/webhooks?id=${encodeURIComponent(h.id)}`))}>
                        <Trash2 className="size-4" aria-hidden />
                        Remove
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}
