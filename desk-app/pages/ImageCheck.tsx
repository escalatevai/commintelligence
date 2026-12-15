import { ImageOff, Loader2, ShieldQuestion } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { ErrorNote, PageHead } from '../components/Bits'

/* Image check: sends the original file to POST /api/detect as multipart
   form data. The route reads provenance markers (C2PA, IPTC, EXIF) and, when
   switched on, adds an AI visual review. The production site has this check
   switched off because the AI review gave false results, so the screen shows
   the server's answer plainly instead of hiding the feature. */

type DetectResult = {
  error?: string
  verdict?: string
  provenance?: { found?: boolean; markers?: string[]; note?: string } | null
  review?: { verdict?: string; note?: string; summary?: string } | null
  note?: string
  limitations?: string
}

export function ImageCheck() {
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<DetectResult | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!file) {
      setError('Choose an image first.')
      return
    }
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/detect', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-Requested-With': 'fetch' },
        body: form,
      })
      const body = (await res.json().catch(() => ({}))) as DetectResult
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
      <PageHead title="Image Check" sub="Read the provenance markers in an original image file and, when the site has it on, ask a visual model for an opinion. This is not proof that an image is real." />

      <div className="mt-5 rounded-card border border-amber/30 bg-amber/10 p-3 text-[13px] leading-relaxed text-muted">
        <strong className="font-medium text-fg">The AI visual check is switched off on this site.</strong> It gave unreliable results (AI-made images rated authentic, and the reverse). The provenance check still reads the file. To
        check a suspected fake, look at who first published it and whether trusted outlets carry it.
      </div>

      <form onSubmit={submit} className="mt-4 rounded-card border border-line bg-surface p-4">
        <label htmlFor="image-file" className="text-[13px] text-muted">
          Original image file
        </label>
        <input
          id="image-file"
          type="file"
          accept="image/*"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null)
            setResult(null)
            setError('')
          }}
          className="mt-2 block w-full cursor-pointer rounded-control border border-line bg-bg px-3 py-2 text-[13px] text-muted file:mr-3 file:rounded-md file:border-0 file:bg-brand/15 file:px-3 file:py-1.5 file:text-[12.5px] file:text-brand-text"
        />
        <p className="mt-2 text-[12px] text-faint">Send the file you downloaded, not a screenshot. A screenshot loses the markers.</p>
        <div className="mt-3 flex justify-end">
          <Button type="submit" disabled={busy || !file}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ShieldQuestion className="size-4" aria-hidden />}
            {busy ? 'Reading the file…' : 'Check the image'}
          </Button>
        </div>
      </form>

      <ErrorNote message={error} />

      {result && (
        <Card className="mt-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{result.verdict ?? 'Checked'}</Badge>
            {result.provenance?.found && <Badge variant="positive">Provenance markers found</Badge>}
          </div>
          {result.provenance?.markers?.length ? <p className="mt-2 text-[13px] text-muted">Markers: {result.provenance.markers.join(', ')}</p> : null}
          {result.provenance?.note && <p className="mt-2 text-[13.5px] leading-relaxed text-fg">{result.provenance.note}</p>}
          {result.review?.summary && <p className="mt-2 text-[13.5px] leading-relaxed text-fg">{result.review.summary}</p>}
          {result.review?.note && <p className="mt-2 text-[13px] text-muted">{result.review.note}</p>}
          {result.note && <p className="mt-2 text-[13px] text-muted">{result.note}</p>}
          {!result.provenance && !result.review && (
            <p className="mt-2 flex items-start gap-2 text-[13px] text-muted">
              <ImageOff className="mt-0.5 size-4 shrink-0 text-faint" aria-hidden />
              The server gave no further detail for this file. Treat it as unchecked.
            </p>
          )}
          {result.limitations && <p className="mt-3 border-t border-line pt-3 text-[12px] leading-relaxed text-faint">{result.limitations}</p>}
        </Card>
      )}
    </section>
  )
}
