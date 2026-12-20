import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Check, Clipboard, FileText, RefreshCw, Sparkles } from 'lucide-react'

import { ApiError, get, post } from '../lib/api'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Label } from '../components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Textarea } from '../components/ui/textarea'

/* Drafts, on the commintelligence Functions:
     GET  /api/draft   the organisation's recent drafts (newest first)
     POST /api/draft   writes new copy with Workers AI and saves it to D1
   A draft that cannot be generated says why. Nothing is shown that the
   backend did not return. */

type Variant = { headline: string; body: string; cta: string; hashtags: string[] }
type DraftRow = { id: string; brief: string; language: string; quality: string; drafts: Variant[]; createdAt: number }
type DraftList = { drafts: DraftRow[] }
type GenerateResult = { success: true; id: string; drafts: Variant[]; language: string; note?: string }

type Client = { id: string; name: string }

const LANGS = [
  ['en', 'English'],
  ['ms', 'Bahasa Malaysia'],
  ['zh', 'Chinese'],
  ['ta', 'Tamil'],
] as const

const MAX_BRIEF = 2000

const when = (ts: number) =>
  new Date(ts * 1000).toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export function Drafts() {
  const [data, setData] = useState<DraftList | null>(null)
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [brief, setBrief] = useState('')
  const [language, setLanguage] = useState('en')
  const [variants, setVariants] = useState(2)
  const [holding, setHolding] = useState(false)
  const [clientId, setClientId] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [copied, setCopied] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    get<DraftList>('/api/draft')
      .then((d) => {
        setData(d)
        setError('')
      })
      .catch((err: unknown) => setError(err instanceof ApiError ? err.message : 'Could not load the drafts.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])
  useEffect(() => {
    get<{ clients: Client[] }>('/api/clients')
      .then((d) => setClients(d.clients ?? []))
      .catch(() => setClients([]))
  }, [])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const text = brief.trim()
    if (!clientId && !text) {
      setFormError('Write a brief, or choose a client to build one from its coverage.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const r = await post<GenerateResult>('/api/draft', {
        ...(text ? { brief: text } : {}),
        ...(clientId ? { coverage: { clientId, days: 7 } } : {}),
        language,
        variants,
        ...(holding ? { holding: true } : {}),
      })
      // The list comes back from the server, so the new draft is shown once.
      // Keeping a local copy as well would show the same draft twice.
      if (r.note) setFormError(r.note)
      setBrief('')
      load()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not write the draft.')
    } finally {
      setBusy(false)
    }
  }

  const copy = async (v: Variant) => {
    const text = [v.headline, v.body, v.cta, ...(v.hashtags ?? [])].filter(Boolean).join('\n\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(v.headline || v.body.slice(0, 20))
      window.setTimeout(() => setCopied(''), 1500)
    } catch {
      setFormError('The browser did not allow copying. Select the text and copy it yourself.')
    }
  }

  // One row per saved draft, even if the server ever returns the same id twice.
  const rows = useMemo(() => {
    const seen = new Set<string>()
    return (data?.drafts ?? []).filter((d) => {
      if (seen.has(d.id)) return false
      seen.add(d.id)
      return true
    })
  }, [data])

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-medium tracking-[-0.015em] text-fg">Drafts</h1>
          <p className="mt-1 text-[14px] text-muted">
            {data ? `${data.drafts.length} recent ${data.drafts.length === 1 ? 'draft' : 'drafts'} saved for this organisation.` : 'Loading drafts…'}
          </p>
        </div>
        <Button type="button" variant="outline" size="lg" onClick={load}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </div>

      <Card className="mt-5 p-4">
        <form onSubmit={submit}>
          <h2 className="flex items-center gap-1.5 text-[15px] font-medium text-fg">
            <Sparkles className="size-4 text-brand-text" aria-hidden />
            New draft
          </h2>
          <Label className="mt-3 text-[13px]">
            Brief
            <Textarea
              value={brief}
              onChange={(e) => setBrief(e.target.value.slice(0, MAX_BRIEF))}
              rows={3}
              placeholder="What should the copy say? For example: hold a calm line on the weekend app slowdown, no blame, promise a fix date."
            />
            <span className="text-[12px] text-faint">
              {brief.length} of {MAX_BRIEF} characters
            </span>
          </Label>

          <div className="mt-3 flex flex-wrap items-end gap-2">
            <Label className="text-[13px]">
              Language
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger className="w-[170px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGS.map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Label>
            <Label className="text-[13px]">
              Variants
              <Select value={String(variants)} onValueChange={(v) => setVariants(Number(v))}>
                <SelectTrigger className="w-[90px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Label>
            <Label className="text-[13px]">
              Build from a client's coverage
              <Select value={clientId || 'none'} onValueChange={(v) => setClientId(v === 'none' ? '' : v)}>
                <SelectTrigger className="w-[220px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No, use my brief</SelectItem>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Label>
            <label className="inline-flex h-10 items-center gap-2 text-[13.5px] text-muted">
              <input type="checkbox" checked={holding} onChange={(e) => setHolding(e.target.checked)} className="size-4 accent-[#1fdc8a]" />
              Holding statement
            </label>
            <Button type="submit" size="lg" disabled={busy} className="ml-auto">
              {busy ? 'Writing…' : 'Write draft'}
            </Button>
          </div>

          {formError && (
            <p role="alert" className="mt-3 rounded-control border border-amber/30 bg-amber/10 px-3 py-2 text-[13px] text-amber">
              {formError}
            </p>
          )}
        </form>
      </Card>

      {error && (
        <p role="alert" className="mt-5 rounded-card border border-danger/30 bg-danger/10 px-4 py-3 text-[14px] text-danger">
          {error}
        </p>
      )}

      {loading && !data && (
        <div className="mt-4 grid gap-2" aria-busy="true">
          {[0, 1].map((i) => (
            <div key={i} className="h-[90px] animate-pulse rounded-card border border-line bg-surface/60" />
          ))}
        </div>
      )}

      {!loading && !error && rows.length === 0 && (
        <Card className="mt-4 p-8 text-center">
          <FileText className="mx-auto size-6 text-faint" aria-hidden />
          <p className="mt-2 text-[15px] text-fg">No drafts yet.</p>
          <p className="mt-1 text-[13.5px] text-muted">Write a brief above. The desk saves each draft to your organisation.</p>
        </Card>
      )}

      <ul className="mt-4 grid gap-3">
        {rows.map((d) => (
          <li key={d.id}>
            <Card className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[14px] text-fg">{d.brief || 'Built from coverage'}</p>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {when(d.createdAt)} · {d.language.toUpperCase()} · {d.quality} · {d.drafts.length}{' '}
                    {d.drafts.length === 1 ? 'version' : 'versions'}
                  </p>
                </div>
              </div>

              <div className="mt-3 grid gap-2">
                {d.drafts.map((v, i) => (
                  <div key={`${d.id}-${i}`} className="rounded-control border border-line bg-surface-2 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[14.5px] font-medium leading-snug text-fg">{v.headline || `Version ${i + 1}`}</h3>
                      <Button type="button" variant="secondary" size="sm" onClick={() => copy(v)} className="shrink-0 text-[12px]">
                        {copied && copied === (v.headline || v.body.slice(0, 20)) ? (
                          <Check className="size-3.5 text-brand-text" aria-hidden />
                        ) : (
                          <Clipboard className="size-3.5" aria-hidden />
                        )}
                        {copied && copied === (v.headline || v.body.slice(0, 20)) ? 'Copied' : 'Copy'}
                      </Button>
                    </div>
                    {v.body && <p className="mt-1.5 whitespace-pre-wrap text-[13.5px] leading-relaxed text-muted">{v.body}</p>}
                    {v.cta && <p className="mt-2 text-[13px] text-fg">{v.cta}</p>}
                    {v.hashtags?.length > 0 && <p className="mt-1.5 text-[12.5px] text-brand-text">{v.hashtags.join(' ')}</p>}
                  </div>
                ))}
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
