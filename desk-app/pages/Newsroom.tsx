import { FilePlus2, Newspaper, Plus, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, del, patch, post } from '../lib/api'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Textarea } from '../components/ui/textarea'
import { EmptyNote, ErrorNote, LoadingRows, PageHead, when } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Newsroom: the organisation's releases and drafts (GET, POST, PATCH, DELETE
   /api/newsroom). Members write and submit; only an owner publishes, so
   nothing goes public without an approval step. */

type Post = {
  id: string
  slug?: string | null
  title: string
  summary?: string
  body?: string
  status: string
  clientName?: string | null
  authorName?: string | null
  publishedAt?: number | null
  createdAt?: number
  updatedAt?: number
}

type NewsroomData = { newsroom: { slug: string; name: string; about?: string | null; contactEmail?: string | null } | null; posts: Post[]; canPublish: boolean }

const statusVariant = (s: string): 'positive' | 'warning' | 'default' | 'outline' =>
  s === 'published' ? 'positive' : s === 'pending' ? 'warning' : 'outline'

export function Newsroom() {
  const { data, error, loading, reload } = useLoad<NewsroomData>('/api/newsroom')
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [acting, setActing] = useState('')

  const posts = data?.posts ?? []
  const room = data?.newsroom

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setActing(id)
    setSaveError('')
    try {
      await fn()
      reload()
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'The action did not complete.')
    } finally {
      setActing('')
    }
  }

  const create = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setSaveError('')
    try {
      await post('/api/newsroom', { title, summary: summary || undefined, body })
      setTitle('')
      setSummary('')
      setBody('')
      setOpen(false)
      reload()
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not save the draft.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <PageHead title="Newsroom" sub="Press releases for the organisation's public newsroom. Members write and submit; an owner approves and publishes. Nothing goes public without that step.">
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
        <Button type="button" onClick={() => setOpen((v) => !v)}>
          <Plus className="size-4" aria-hidden />
          New draft
        </Button>
      </PageHead>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <StatCard label="Drafts" value={data ? posts.filter((p) => p.status === 'draft').length : '—'} note="Being written" />
        <StatCard label="Waiting approval" value={data ? posts.filter((p) => p.status === 'pending').length : '—'} note="Owner to review" />
        <StatCard label="Published" value={data ? posts.filter((p) => p.status === 'published').length : '—'} note="Visible on the public page" />
      </div>

      {!room && data && (
        <div className="mt-4 rounded-card border border-line bg-surface/70 p-3 text-[13px] leading-relaxed text-muted">
          The public newsroom is not set up yet. An owner sets the address (slug), name and press contact in the full app. Drafts can be written here and held until then.
        </div>
      )}
      {room && (
        <p className="mt-4 text-[13px] text-muted">
          Public newsroom: <span className="text-fg">{room.name}</span> at{' '}
          <a href={`/n/${room.slug}`} target="_blank" rel="noreferrer" className="text-brand-text hover:underline">
            /n/{room.slug}
          </a>
          {room.contactEmail ? ` · press contact ${room.contactEmail}` : ''}
        </p>
      )}

      {open && (
        <form onSubmit={create} className="mt-4 rounded-card border border-line bg-surface p-4">
          <h2 className="text-[15px] font-medium text-fg">New release draft</h2>
          <div className="mt-3 grid gap-3">
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Title
              <Input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} placeholder="Release headline" />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Summary (optional)
              <Input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="One line shown in the release list" />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Body
              <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} required placeholder="The release text. Plain paragraphs work best." />
            </label>
          </div>
          <ErrorNote message={saveError} />
          <div className="mt-3 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !title.trim() || !body.trim()}>
              {busy ? 'Saving…' : 'Save draft'}
            </Button>
          </div>
        </form>
      )}

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows />}

      {!loading && !error && data && posts.length === 0 && (
        <EmptyNote icon={Newspaper} title="No releases yet." text="Write a draft here, then submit it for approval. Links to a client and the public page setup are in the full app." />
      )}

      {posts.length > 0 && (
        <div className="mt-4 grid gap-2">
          {posts.map((p) => (
            <Card key={p.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h2 className="text-[15.5px] font-medium text-fg">{p.title}</h2>
                  {p.summary && <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{p.summary}</p>}
                  <p className="mt-1.5 text-[12.5px] text-faint">
                    {[p.authorName, p.clientName, p.publishedAt ? `published ${when(p.publishedAt)}` : p.updatedAt ? `updated ${when(p.updatedAt)}` : null].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <Badge variant={statusVariant(p.status)}>{p.status}</Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                {(p.status === 'draft' || p.status === 'rejected') && (
                  <Button type="button" size="sm" variant="outline" disabled={acting === p.id} onClick={() => act(p.id, () => patch(`/api/newsroom?id=${p.id}`, { action: 'submit' }))}>
                    Submit for approval
                  </Button>
                )}
                {data?.canPublish && p.status === 'pending' && (
                  <>
                    <Button type="button" size="sm" disabled={acting === p.id} onClick={() => act(p.id, () => patch(`/api/newsroom?id=${p.id}`, { action: 'publish' }))}>
                      Publish
                    </Button>
                    <Button type="button" size="sm" variant="outline" disabled={acting === p.id} onClick={() => act(p.id, () => patch(`/api/newsroom?id=${p.id}`, { action: 'reject' }))}>
                      Send back
                    </Button>
                  </>
                )}
                {data?.canPublish && p.status === 'published' && (
                  <Button type="button" size="sm" variant="outline" disabled={acting === p.id} onClick={() => act(p.id, () => patch(`/api/newsroom?id=${p.id}`, { action: 'unpublish' }))}>
                    Unpublish
                  </Button>
                )}
                {p.status === 'draft' && (
                  <Button type="button" size="sm" variant="ghost" disabled={acting === p.id} onClick={() => act(p.id, () => del(`/api/newsroom?id=${p.id}`))}>
                    Delete draft
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
      <p className="mt-3 flex items-start gap-1.5 text-[12px] text-faint">
        <FilePlus2 className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        Edit text and link a client in the full app. The desk handles drafts, submission, approval and publishing.
      </p>
    </section>
  )
}
