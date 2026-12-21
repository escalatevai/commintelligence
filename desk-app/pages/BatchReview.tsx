import { Files, Loader2 } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { ErrorNote, PageHead } from '../components/Bits'
import { StatCard } from '../components/StatCard'

/* Batch Review: sends several images at once to POST /api/batch. Each file
   gets the same provenance check and (when enabled) AI visual review as the
   single Image Check, and the batch shows which files need a closer look. */

type Row = {
  name: string
  type?: string
  size?: number
  verdict: string
  error?: string
  reviewError?: string | null
  provenance?: { markers?: string[]; generator?: string | null } | null
  review?: { indicators?: string[]; reasoning?: string } | null
}
type BatchResult = { error?: string; id?: string; total?: number; flagged?: number; results?: Row[]; limitations?: string }

const MAX_FILES = 10
const verdictVariant = (v: string) => (v === 'likely_ai' || v === 'declared_ai' ? 'negative' : v === 'no_strong_signals' ? 'positive' : v === 'inconclusive' ? 'warning' : 'outline')
const verdictLabel = (v: string) => v.replace(/_/g, ' ')

export function BatchReview() {
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<BatchResult | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!files.length) {
      setError('Choose at least one image.')
      return
    }
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const form = new FormData()
      for (const f of files) form.append('files', f)
      const res = await fetch('/api/batch', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-Requested-With': 'fetch' },
        body: form,
      })
      const body = (await res.json().catch(() => ({}))) as BatchResult
      if (!res.ok && body.error) setError(body.error)
      else setResult(body)
    } catch {
      setError('Could not reach the desk. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <PageHead title="Batch Review" sub="Check several image files in one pass. Each file gets its own result. A clean result is not proof that a file is real." />

      <form onSubmit={submit} className="mt-5 rounded-card border border-line bg-surface p-4">
        <label htmlFor="batch-files" className="text-[13px] text-muted">
          Image files (up to {MAX_FILES})
        </label>
        <input
          id="batch-files"
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => {
            setFiles(Array.from(e.target.files ?? []).slice(0, MAX_FILES))
            setResult(null)
            setError('')
          }}
          className="mt-2 block w-full cursor-pointer rounded-control border border-line bg-bg px-3 py-2 text-[13px] text-muted file:mr-3 file:rounded-md file:border-0 file:bg-brand/15 file:px-3 file:py-1.5 file:text-[12.5px] file:text-brand-text"
        />
        <p className="mt-2 text-[12px] text-faint">
          {files.length ? `${files.length} ${files.length === 1 ? 'file' : 'files'} selected.` : 'Send original files, not screenshots. A screenshot loses the provenance markers.'}
        </p>
        <div className="mt-3 flex justify-end">
          <Button type="submit" disabled={busy || !files.length}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Files className="size-4" aria-hidden />}
            {busy ? 'Checking the files…' : `Check ${files.length || ''} ${files.length === 1 ? 'file' : 'files'}`.trim()}
          </Button>
        </div>
      </form>

      <ErrorNote message={error} />

      {result && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3">
            <StatCard label="Files checked" value={result.total ?? result.results?.length ?? 0} note="In this batch" />
            <StatCard label="Flagged" value={result.flagged ?? 0} note="AI-made or declared AI" />
          </div>
          <Card className="mt-4 p-5">
            <ul className="grid gap-2">
              {(result.results ?? []).map((r, i) => (
                <li key={i} className="rounded-card border border-line p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-fg">{r.name}</span>
                    <Badge variant={verdictVariant(r.verdict)}>{verdictLabel(r.verdict)}</Badge>
                  </div>
                  {r.error && <p className="mt-1.5 text-[13px] text-danger">{r.error}</p>}
                  {r.provenance?.markers?.length ? <p className="mt-1.5 text-[12.5px] text-muted">Markers: {r.provenance.markers.join(', ')}</p> : null}
                  {r.provenance?.generator && <p className="mt-1 text-[12.5px] text-muted">Generator named in metadata: {r.provenance.generator}</p>}
                  {r.review?.reasoning && <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{r.review.reasoning}</p>}
                  {r.reviewError && <p className="mt-1 text-[12px] text-faint">{r.reviewError}</p>}
                </li>
              ))}
            </ul>
            {result.limitations && <p className="mt-3 border-t border-line pt-3 text-[12px] leading-relaxed text-faint">{result.limitations}</p>}
          </Card>
        </>
      )}
    </section>
  )
}
