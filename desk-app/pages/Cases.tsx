import { FolderOpen, Plus, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, post } from '../lib/api'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Textarea } from '../components/ui/textarea'
import { EmptyNote, ErrorNote, LoadingRows, PageHead, when } from '../components/Bits'
import { useLoad } from '../lib/useLoad'

/* Case Files: records of a media review (GET, POST /api/cases). A case is a
   record, not forensic proof: the desk stores the references a person gives. */

type CaseRow = {
  id: string
  title: string
  mediaType: string
  sourceName?: string | null
  sourceUrl?: string | null
  claimText?: string | null
  status: string
  evidenceStrength?: string | null
  conclusionNote?: string | null
  createdByName?: string | null
  createdAt: number
  updatedAt?: number
  evidenceCount?: number
  independentSources?: number
}

const MEDIA = ['print_clipping', 'broadcast_clip', 'web_article', 'social_post', 'image', 'video', 'audio', 'document', 'other']
const STATUSES = ['unverified', 'in_review', 'corroborated', 'disputed', 'inconclusive']
const label = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
const statusVariant = (s: string): 'positive' | 'negative' | 'warning' | 'default' =>
  s === 'corroborated' ? 'positive' : s === 'disputed' ? 'negative' : s === 'in_review' ? 'warning' : 'default'

export function Cases() {
  const [status, setStatus] = useState('all')
  const { data, error, loading, reload } = useLoad<{ cases: CaseRow[]; note?: string }>(`/api/cases${status === 'all' ? '' : `?status=${status}`}`)
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [mediaType, setMediaType] = useState('web_article')
  const [sourceName, setSourceName] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [claimText, setClaimText] = useState('')
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState('')

  const cases = data?.cases ?? []

  const create = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setSaveError('')
    try {
      await post('/api/cases', { title, mediaType, sourceName: sourceName || undefined, sourceUrl: sourceUrl || undefined, claimText: claimText || undefined })
      setTitle('')
      setSourceName('')
      setSourceUrl('')
      setClaimText('')
      setOpen(false)
      reload()
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not save the case.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <PageHead title="Case Files" sub="A record of each media review: what was checked, the references given, and the conclusion. A case file is not forensic authentication.">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-[150px]" aria-label="Status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {label(s)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
        <Button type="button" onClick={() => setOpen((v) => !v)}>
          <Plus className="size-4" aria-hidden />
          New case
        </Button>
      </PageHead>

      {open && (
        <form onSubmit={create} className="mt-5 rounded-card border border-line bg-surface p-4">
          <h2 className="text-[15px] font-medium text-fg">New case file</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Title
              <Input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} placeholder="What is under review" />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Media type
              <Select value={mediaType} onValueChange={setMediaType}>
                <SelectTrigger aria-label="Media type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MEDIA.map((m) => (
                    <SelectItem key={m} value={m}>
                      {label(m)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Source name
              <Input value={sourceName} onChange={(e) => setSourceName(e.target.value)} maxLength={150} placeholder="Outlet or account" />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Source link
              <Input value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} type="url" placeholder="https://…" />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted md:col-span-2">
              Claim or caption
              <Textarea value={claimText} onChange={(e) => setClaimText(e.target.value)} rows={2} maxLength={2000} placeholder="The words that go with the media" />
            </label>
          </div>
          <ErrorNote message={saveError} />
          <div className="mt-3 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || title.trim().length < 2}>
              {busy ? 'Saving…' : 'Create case'}
            </Button>
          </div>
        </form>
      )}

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows />}

      {!loading && !error && data && cases.length === 0 && (
        <EmptyNote icon={FolderOpen} title="No case files here." text="Open a case when a clip, image or post needs a recorded review. Add the basic details with New case. Evidence and conclusions are not added on this screen yet." />
      )}

      {cases.length > 0 && (
        <div className="mt-5 grid gap-2">
          {cases.map((c) => (
            <Card key={c.id} className="p-4 transition-colors hover:border-line-strong">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h2 className="text-[15.5px] font-medium text-fg">{c.title}</h2>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {[label(c.mediaType), c.sourceName, c.createdByName, when(c.createdAt)].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <Badge variant={statusVariant(c.status)}>{label(c.status)}</Badge>
              </div>
              {c.claimText && <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-muted">“{c.claimText}”</p>}
              {c.conclusionNote && <p className="mt-2 text-[13px] text-muted">Conclusion: {c.conclusionNote}</p>}
              <p className="mt-2 text-[12px] text-faint">
                {c.evidenceCount ?? 0} evidence {(c.evidenceCount ?? 0) === 1 ? 'entry' : 'entries'} · {c.independentSources ?? 0} independent {(c.independentSources ?? 0) === 1 ? 'source' : 'sources'}
                {c.sourceUrl ? (
                  <>
                    {' · '}
                    <a href={c.sourceUrl} target="_blank" rel="noreferrer" className="text-brand-text hover:underline">
                      Open source
                    </a>
                  </>
                ) : null}
              </p>
            </Card>
          ))}
        </div>
      )}
      {data?.note && <p className="mt-3 text-[12px] leading-relaxed text-faint">{data.note}</p>}
    </section>
  )
}
