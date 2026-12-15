import { useState } from 'react'
import type { FormEvent } from 'react'
import { CircleAlert, CircleCheck, Plus, Rss, Trash2 } from 'lucide-react'

import { Badge } from '../components/Badge'
import { Button, IconButton } from '../components/Button'
import { Card, CardHeader } from '../components/Card'
import { Container } from '../components/Container'
import { Input, Select, Switch } from '../components/Field'
import { EmptyState, Notice, Skeleton } from '../components/Misc'
import { useToast } from '../components/Toast'
import { LANGS, LANG_LABEL } from '../data'
import type { Lang } from '../data'
import { ApiError, del, patch, post } from '../lib/api'
import { useFeeds } from '../lib/desk'
import { formatDateTime } from '../lib/format'
import { validateFeed } from '../shared/validate'
import type { Errors } from '../shared/validate'

/** Feed management: what the puller reads, its health, and the add form. Rows live in D1. */
export function Feeds() {
  const { data, error, loading, reload } = useFeeds()
  const toast = useToast()
  const [form, setForm] = useState<{ name: string; url: string; lang: Lang }>({ name: '', url: '', lang: 'en' })
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  const feeds = data?.feeds ?? []
  const active = feeds.filter((f) => f.active).length
  const failing = feeds.filter((f) => f.lastError && f.active)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const v = validateFeed(form)
    setErrors(v.ok ? {} : v.errors)
    if (!v.ok) return
    setBusy(true)
    setFormError('')
    try {
      await post('/api/feeds', form)
      toast(`${form.name} added. The puller picks it up on the next run.`)
      setForm({ name: '', url: '', lang: 'en' })
      reload()
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields)
        setFormError(Object.keys(err.fields).length ? '' : err.message)
      }
    } finally {
      setBusy(false)
    }
  }

  const toggle = async (id: string, name: string, on: boolean) => {
    try {
      await patch(`/api/feeds/${id}`, { active: !on })
      toast(`${name} ${on ? 'muted' : 'unmuted'}. The puller uses active feeds only.`)
      reload()
    } catch {
      toast('The desk could not change that feed.')
    }
  }

  const remove = async (id: string, name: string) => {
    try {
      await del(`/api/feeds/${id}`)
      toast(`${name} removed from this desk.`)
      reload()
    } catch {
      toast('The desk could not remove that feed.')
    }
  }

  return (
    <Container wide className="py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] leading-tight font-normal tracking-[-0.025em]">Feeds</h1>
          <p className="mt-1 text-[15px] text-muted">
            {feeds.length} sources, {active} active. {failing.length ? `${failing.length} failing.` : 'All active feeds answered on the last run.'}
          </p>
        </div>
      </div>

      {error && (
        <Notice tone="error" title="The feed list did not load" className="mt-5" action={<Button size="sm" variant="secondary" onClick={reload}>Retry</Button>}>
          {error}
        </Notice>
      )}

      {failing.length > 0 && (
        <Notice tone="error" title="A feed is failing" className="mt-5">
          {failing.map((f) => f.name).join(', ')} returned an error on the last poll. The puller writes health back on every run; a dead source shows up here.
        </Notice>
      )}

      {loading ? (
        <Skeleton className="mt-6 h-64 w-full" />
      ) : feeds.length === 0 ? (
        <EmptyState className="mt-6" icon={<Rss className="size-5" />} title="No feeds in D1" body="Add an outlet below. The puller only reads active feeds." />
      ) : (
        <Card className="mt-6 overflow-hidden">
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Feeds table">
            <table className="w-full min-w-[820px] text-left text-[14.5px]">
              <caption className="sr-only">Feeds and their last poll health</caption>
              <thead className="border-b text-[13px] text-muted">
                <tr>
                  <th scope="col" className="px-5 py-3 font-normal">Outlet</th>
                  <th scope="col" className="px-3 py-3 font-normal">Language</th>
                  <th scope="col" className="px-3 py-3 font-normal">Last items</th>
                  <th scope="col" className="px-3 py-3 font-normal">Last health</th>
                  <th scope="col" className="px-3 py-3 font-normal">Active</th>
                  <th scope="col" className="px-5 py-3 font-normal"><span className="sr-only">Remove</span></th>
                </tr>
              </thead>
              <tbody>
                {feeds.map((f) => (
                  <tr key={f.id} className="border-b border-white/5 last:border-0">
                    <td className="px-5 py-3">
                      <p className="flex items-center gap-2 font-medium">
                        <Rss aria-hidden className="size-3.5 text-brand-text" />
                        {f.name}
                      </p>
                      <p className="max-w-[360px] truncate font-mono text-[12.5px] text-muted">{f.url}</p>
                    </td>
                    <td className="px-3 py-3 text-muted">{LANG_LABEL[f.lang]}</td>
                    <td className="px-3 py-3 tabular-nums text-muted">{f.lastItems}</td>
                    <td className="px-3 py-3">
                      {f.lastError ? (
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          <Badge tone="danger"><CircleAlert aria-hidden className="size-3" /> Error</Badge>
                          <span className="text-[12.5px] text-muted">{f.lastError}</span>
                        </span>
                      ) : (
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          <Badge tone="brand"><CircleCheck aria-hidden className="size-3" /> OK</Badge>
                          <span className="text-[12.5px] text-muted">{f.lastOk ? formatDateTime(f.lastOk) : 'Not polled yet'}</span>
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <Switch label={f.active ? 'On' : 'Off'} checked={f.active} onChange={() => void toggle(f.id, f.name, f.active)} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <IconButton size="sm" label={`Remove ${f.name}`} onClick={() => void remove(f.id, f.name)}>
                        <Trash2 className="size-4" />
                      </IconButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card className="mt-6 p-6">
        <form onSubmit={submit} noValidate className="grid gap-5">
          <CardHeader title="Add a source" sub="The row goes to D1. The puller reads active feeds on its next run and writes health back." />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="Outlet name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Free Malaysia Today" error={errors.name} />
            <Select label="Language" value={form.lang} onChange={(e) => setForm({ ...form, lang: e.target.value as Lang })} error={errors.lang}>
              {LANGS.map((l) => (
                <option key={l} value={l}>
                  {LANG_LABEL[l]}
                </option>
              ))}
            </Select>
          </div>
          <Input label="Feed address" type="url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://example.com/rss" error={errors.url} hint="RSS or Atom only. The URL must be https." />
          {formError && <Notice tone="error">{formError}</Notice>}
          <div className="flex justify-end">
            <Button type="submit" loading={busy} icon={<Plus className="size-4" />}>
              Add feed
            </Button>
          </div>
        </form>
      </Card>
    </Container>
  )
}
