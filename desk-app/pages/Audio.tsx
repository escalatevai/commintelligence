import { Loader2, Mic, RefreshCw, Upload } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError } from '../lib/api'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { EmptyNote, ErrorNote, LoadingRows, PageHead, toneVariant, when } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Audio Coverage: audio and video clips transcribed for this organisation
   (GET /api/audio; GET /api/audio?id=; POST /api/audio?source=...&language=).
   The desk lists the clips and shows one clip's transcript and mentions.
   Files up to the server limit are accepted here; larger uploads and
   video-site links stay in the full app. */

type Clip = { id: string; source: string | null; kind?: string; language?: string | null; durationSec?: number | null; createdAt: number; hasAudio: boolean; mentions: number }
type Detail = {
  transcript: {
    id: string
    source?: string | null
    kind?: string
    summary?: string | null
    topics?: string[]
    language?: string | null
    durationSec?: number | null
    createdAt?: number
    hasAudio?: boolean
    hasVideo?: boolean
    segments?: { start?: number; end?: number; text?: string; startSec?: number }[]
    lipsync?: {
      segments: { startSec: number; said: string; frameAt: number | null; mouthVisible: boolean; lipRead?: string; verdict: string; note?: string }[]
      summary: { checked: number; match: number; mismatch: number; unclear: number }
      limitations?: string
    } | null
  }
  mentions: { id: string; entity: string; context?: string; startSec?: number; sentiment?: string; confidence?: number; via?: string }[]
}

const mmss = (s: number | null | undefined) => {
  if (s == null) return ''
  const m = Math.floor(s / 60)
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

export function Audio() {
  const list = useLoad<{ transcripts: Clip[]; maxBytes?: number }>('/api/audio')
  const [id, setId] = useState('')
  const detail = useLoad<Detail>(id ? `/api/audio?id=${id}` : null)
  const [source, setSource] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [lipBusy, setLipBusy] = useState(false)
  const [lipError, setLipError] = useState('')
  const clips = list.data?.transcripts ?? []
  const maxMB = list.data?.maxBytes ? Math.floor(list.data.maxBytes / 1048576) : 8

  const upload = async (e: FormEvent) => {
    e.preventDefault()
    if (!file) return
    if (list.data?.maxBytes && file.size > list.data.maxBytes) {
      setError(`That file is larger than the ${maxMB} MB limit. Upload larger files in the full app.`)
      return
    }
    setBusy(true)
    setError('')
    try {
      const res = await fetch(`/api/audio?source=${encodeURIComponent(source || file.name)}&language=auto${file.type.startsWith('video/') ? '&kind=video' : ''}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-Requested-With': 'fetch' },
        body: file,
      })
      const body = (await res.json().catch(() => ({}))) as { error?: string; id?: string }
      if (!res.ok) throw new ApiError(body.error ?? `Upload failed (${res.status}).`, res.status)
      setFile(null)
      setSource('')
      list.reload()
      if (body.id) setId(body.id)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the desk.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <PageHead title="Audio Coverage" sub="Audio and video clips transcribed for mentions of your clients, with the tone and confidence of each mention. Tone is an AI estimate, not a fact.">
        <Button type="button" variant="outline" onClick={() => { list.reload(); if (id) detail.reload() }}>
          <RefreshCw className={list.loading || detail.loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <StatCard label="Clips" value={list.data ? clips.length : '—'} note="Newest first" />
        <StatCard label="Mentions" value={list.data ? clips.reduce((n, c) => n + (c.mentions ?? 0), 0) : '—'} note="Client mentions found" />
        <StatCard label="Upload limit" value={`${maxMB} MB`} note="Here; larger files in the full app" />
      </div>

      <form onSubmit={upload} className="mt-4 rounded-card border border-line bg-surface p-4">
        <h2 className="flex items-center gap-2 text-[15px] font-medium text-fg">
          <Upload className="size-4 text-brand-text" aria-hidden />
          Transcribe a clip
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <label className="flex flex-col gap-1.5 text-[13px] text-muted">
            Audio or video file
            <input
              type="file"
              accept="audio/*,video/*"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full cursor-pointer rounded-control border border-line bg-bg px-3 py-2 text-[13px] text-muted file:mr-3 file:rounded-md file:border-0 file:bg-brand/15 file:px-3 file:py-1.5 file:text-[12.5px] file:text-brand-text"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] text-muted">
            Label (optional)
            <Input value={source} onChange={(e) => setSource(e.target.value)} maxLength={120} placeholder="Example: TV3 evening news" />
          </label>
          <div className="flex items-end">
            <Button type="submit" disabled={busy || !file} className="w-full">
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Mic className="size-4" aria-hidden />}
              {busy ? 'Transcribing…' : 'Upload'}
            </Button>
          </div>
        </div>
        <p className="mt-2 text-[12px] text-faint">Up to {maxMB} MB per file. Transcription uses AI credits. Large video files and platform video pages are handled in the full app.</p>
      </form>

      <ErrorNote message={error || list.error} />
      {list.loading && !list.data && <LoadingRows />}

      {!list.loading && !list.error && list.data && clips.length === 0 && (
        <EmptyNote icon={Mic} title="No clips yet." text="Upload an audio or video file to find mentions of your clients in the sound." />
      )}

      {clips.length > 0 && (
        <div className="mt-4 grid gap-2">
          {clips.map((c) => (
            <button key={c.id} type="button" onClick={() => setId(id === c.id ? '' : c.id)} className="text-left">
              <Card className={`p-4 transition-colors hover:border-line-strong ${id === c.id ? 'border-brand/40 bg-brand/8' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[14.5px] text-fg">{c.source || 'Untitled clip'}</p>
                    <p className="mt-1 text-[12.5px] text-muted">
                      {[c.kind === 'video' ? 'Video' : 'Audio', c.language, c.durationSec ? mmss(c.durationSec) : null, when(c.createdAt)].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <Badge variant={c.mentions > 0 ? 'positive' : 'outline'}>{c.mentions} {c.mentions === 1 ? 'mention' : 'mentions'}</Badge>
                </div>
              </Card>
            </button>
          ))}
        </div>
      )}

      {id && detail.loading && !detail.data && <LoadingRows count={2} />}
      <ErrorNote message={detail.error} />
      {detail.data && (
        <Card className="mt-4 p-5">
          <h2 className="text-[16px] font-medium text-fg">{detail.data.transcript.source || 'Clip transcript'}</h2>
          <p className="mt-1 text-[12.5px] text-muted">
            {[detail.data.transcript.language, detail.data.transcript.durationSec ? mmss(detail.data.transcript.durationSec) : null, when(detail.data.transcript.createdAt)].filter(Boolean).join(' · ')}
          </p>
          {detail.data.transcript.summary && <p className="mt-3 text-[14px] leading-relaxed text-fg">{detail.data.transcript.summary}</p>}
          {detail.data.transcript.topics && detail.data.transcript.topics.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {detail.data.transcript.topics.map((t, i) => (
                <Badge key={i} variant="outline">{t}</Badge>
              ))}
            </div>
          )}

          {detail.data.mentions.length > 0 && (
            <>
              <h3 className="mt-5 text-[12px] uppercase tracking-[0.08em] text-faint">Mentions · {detail.data.mentions.length}</h3>
              <ul className="mt-2 grid gap-2">
                {detail.data.mentions.map((m) => (
                  <li key={m.id} className="rounded-card border border-line p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] tabular-nums text-faint">{mmss(m.startSec)}</span>
                      <span className="text-[14px] font-medium text-fg">{m.entity}</span>
                      {m.sentiment && <Badge variant={toneVariant(m.sentiment)}>{m.sentiment}{m.confidence != null ? ` · ${m.confidence}%` : ''}</Badge>}
                      {m.via && <span className="text-[11.5px] text-faint">via {m.via}</span>}
                    </div>
                    {m.context && <p className="mt-1.5 text-[13px] leading-relaxed text-muted">“{m.context}”</p>}
                  </li>
                ))}
              </ul>
            </>
          )}

          {detail.data.transcript.kind === 'video' && detail.data.transcript.hasAudio && (
            <div className="mt-5 rounded-card border border-line p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-[13.5px] font-medium text-fg">Lip-sync check</h3>
                  <p className="mt-0.5 text-[12px] text-faint">Compare a few frames with the transcript. An AI opinion, not proof.</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={lipBusy}
                  onClick={async () => {
                    setLipBusy(true)
                    setLipError('')
                    try {
                      const res = await fetch(`/api/lipsync?id=${encodeURIComponent(detail.data!.transcript.id)}`, {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: { 'X-Requested-With': 'fetch' },
                      })
                      const body = (await res.json().catch(() => ({}))) as { error?: string }
                      if (!res.ok) throw new ApiError(body.error ?? `Check failed (${res.status}).`, res.status)
                      detail.reload()
                    } catch (err) {
                      setLipError(err instanceof ApiError ? err.message : 'Could not reach the desk.')
                    } finally {
                      setLipBusy(false)
                    }
                  }}
                >
                  {lipBusy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                  {detail.data.transcript.lipsync ? 'Check again' : 'Check lip-sync'}
                </Button>
              </div>
              <ErrorNote message={lipError} />
              {detail.data.transcript.lipsync && (
                <div className="mt-3">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="positive">{detail.data.transcript.lipsync.summary.match} match</Badge>
                    <Badge variant="negative">{detail.data.transcript.lipsync.summary.mismatch} mismatch</Badge>
                    <Badge variant="outline">{detail.data.transcript.lipsync.summary.unclear} unclear</Badge>
                  </div>
                  <ul className="mt-2 grid gap-2">
                    {detail.data.transcript.lipsync.segments.map((s, i) => (
                      <li key={i} className="rounded-card border border-line p-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[12px] tabular-nums text-faint">{mmss(s.startSec)}</span>
                          <Badge variant={s.verdict === 'match' ? 'positive' : s.verdict === 'mismatch' ? 'negative' : 'outline'}>{s.verdict}</Badge>
                          {s.lipRead && <span className="text-[12px] text-muted">Mouth looks like: “{s.lipRead}”</span>}
                        </div>
                        <p className="mt-1 text-[13px] text-fg">Said: “{s.said}”</p>
                        {s.note && <p className="mt-1 text-[12.5px] text-muted">{s.note}</p>}
                      </li>
                    ))}
                  </ul>
                  {detail.data.transcript.lipsync.limitations && <p className="mt-2 text-[12px] leading-relaxed text-faint">{detail.data.transcript.lipsync.limitations}</p>}
                </div>
              )}
            </div>
          )}

          {detail.data.transcript.segments && detail.data.transcript.segments.length > 0 && (
            <>
              <h3 className="mt-5 text-[12px] uppercase tracking-[0.08em] text-faint">Transcript</h3>
              <div className="mt-2 max-h-[320px] overflow-y-auto rounded-card border border-line bg-bg p-3">
                {detail.data.transcript.segments.map((s, i) => (
                  <p key={i} className="mb-2 text-[13px] leading-relaxed text-muted last:mb-0">
                    <span className="mr-2 tabular-nums text-faint">{mmss(s.startSec ?? s.start)}</span>
                    {s.text}
                  </p>
                ))}
              </div>
            </>
          )}
        </Card>
      )}
    </section>
  )
}
