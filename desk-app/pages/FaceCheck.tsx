import { Loader2, ScanFace } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { ErrorNote, PageHead } from '../components/Bits'

/* Face Check: sends an image to POST /api/face. The answer describes the
   expressions the models read in clearly visible faces. It never identifies a
   person. It is an AI estimate, not proof. */

type FaceResult = {
  error?: string
  count?: number
  faces?: { expression: string; confidence: string; details?: string }[]
  summary?: string
  limitations?: string
}

const tone = (c: string | undefined) => (c === 'High' ? 'positive' : c === 'Medium' ? 'warning' : 'muted')

export function FaceCheck() {
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<FaceResult | null>(null)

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
      const res = await fetch('/api/face', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-Requested-With': 'fetch' },
        body: form,
      })
      const body = (await res.json().catch(() => ({}))) as FaceResult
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
      <PageHead title="Face & Expression Check" sub="Describe the visible faces and expressions in an image. An AI reading only: it does not identify anyone and is not proof of how a person feels." />

      <form onSubmit={submit} className="mt-5 rounded-card border border-line bg-surface p-4">
        <label htmlFor="face-file" className="text-[13px] text-muted">
          Image file (JPEG, PNG or WebP)
        </label>
        <input
          id="face-file"
          type="file"
          accept="image/*"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null)
            setResult(null)
            setError('')
          }}
          className="mt-2 block w-full cursor-pointer rounded-control border border-line bg-bg px-3 py-2 text-[13px] text-muted file:mr-3 file:rounded-md file:border-0 file:bg-brand/15 file:px-3 file:py-1.5 file:text-[12.5px] file:text-brand-text"
        />
        <div className="mt-3 flex justify-end">
          <Button type="submit" disabled={busy || !file}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ScanFace className="size-4" aria-hidden />}
            {busy ? 'Reading the faces…' : 'Check the faces'}
          </Button>
        </div>
      </form>

      <ErrorNote message={error} />

      {result && (
        <Card className="mt-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{result.count ?? result.faces?.length ?? 0} {(result.count ?? result.faces?.length ?? 0) === 1 ? 'face' : 'faces'}</Badge>
          </div>
          {result.summary && <p className="mt-2 text-[14px] leading-relaxed text-fg">{result.summary}</p>}
          {result.faces && result.faces.length > 0 && (
            <ul className="mt-3 grid gap-2">
              {result.faces.map((f, i) => (
                <li key={i} className="rounded-card border border-line p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-medium text-fg">{f.expression}</span>
                    <Badge variant={tone(f.confidence)}>{f.confidence} confidence</Badge>
                  </div>
                  {f.details && <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{f.details}</p>}
                </li>
              ))}
            </ul>
          )}
          {result.limitations && <p className="mt-3 border-t border-line pt-3 text-[12px] leading-relaxed text-faint">{result.limitations}</p>}
        </Card>
      )}
    </section>
  )
}
