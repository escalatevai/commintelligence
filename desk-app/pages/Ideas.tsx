import { Lightbulb, Loader2, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, post } from '../lib/api'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { ClientSelect, DaysSelect, ErrorNote, PageHead } from '../components/Bits'

/* Audience & Ideas: an AI brief grounded in the client's real coverage
   (POST /api/marketing-brief { clientId, days, focus? }). Audiences are
   estimates from the coverage, not survey facts. The tool drafts words,
   it posts nothing. */

type Brief = {
  summary: string
  audiences: { name: string; why: string; channels: string[]; confidence: string }[]
  messages: string[]
  hooks: string[]
  contentIdeas: { title: string; channel: string; format: string; angle: string; basedOn: string }[]
  risks: string[]
  avoid: string[]
  nextSteps: string[]
  basedOn?: { mentions: number; netSentiment: number | null }
  client?: { id: string; name: string }
}

export function Ideas() {
  const [clientId, setClientId] = useState('')
  const [days, setDays] = useState(30)
  const [focus, setFocus] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [brief, setBrief] = useState<Brief | null>(null)
  const [capTitle, setCapTitle] = useState('')
  const [capChannel, setCapChannel] = useState('linkedin')
  const [capAngle, setCapAngle] = useState('')
  const [capBusy, setCapBusy] = useState(false)
  const [caption, setCaption] = useState('')

  const run = async (e: FormEvent) => {
    e.preventDefault()
    if (!clientId) {
      setError('Choose a client first.')
      return
    }
    setBusy(true)
    setError('')
    setBrief(null)
    setCaption('')
    try {
      const out = await post<Brief>('/api/marketing-brief', { clientId, days, ...(focus.trim() ? { focus: focus.trim() } : {}) })
      setBrief(out)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'The brief could not be written just now.')
    } finally {
      setBusy(false)
    }
  }

  const draftCaption = async (e: FormEvent) => {
    e.preventDefault()
    if (!clientId || !capTitle.trim()) return
    setCapBusy(true)
    setError('')
    setCaption('')
    try {
      const out = await post<{ caption: string }>('/api/marketing-brief', { clientId, caption: { title: capTitle.trim(), channel: capChannel, angle: capAngle.trim() } })
      setCaption(out.caption)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'The caption could not be drafted.')
    } finally {
      setCapBusy(false)
    }
  }

  return (
    <section>
      <PageHead title="Audience & Ideas" sub="Audiences, messages, hooks and content ideas grounded in the client's stored coverage. Audience notes are estimates from coverage, not survey data. Nothing is posted." />

      <form onSubmit={run} className="mt-5 rounded-card border border-line bg-surface p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="flex flex-col gap-1.5 text-[13px] text-muted">
            Client
            <ClientSelect value={clientId} onChange={setClientId} />
          </div>
          <div className="flex flex-col gap-1.5 text-[13px] text-muted">
            Coverage window
            <DaysSelect value={days} onChange={setDays} options={[30, 90, 180]} />
          </div>
          <label className="flex flex-col gap-1.5 text-[13px] text-muted xl:col-span-2">
            Focus (optional)
            <Input value={focus} onChange={(e) => setFocus(e.target.value)} maxLength={300} placeholder="Example: a Raya savings campaign for young adults" />
          </label>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-[12px] text-faint">One AI request. Uses the last {days} days of coverage.</span>
          <Button type="submit" disabled={busy || !clientId}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Lightbulb className="size-4" aria-hidden />}
            {busy ? 'Writing the brief…' : 'Write the brief'}
          </Button>
        </div>
      </form>

      <ErrorNote message={error} />

      {brief && (
        <div className="mt-5 grid gap-3">
          {brief.summary && (
            <Card className="p-5">
              <h2 className="text-[15px] font-medium text-fg">Summary</h2>
              <p className="mt-2 text-[14.5px] leading-relaxed text-fg">{brief.summary}</p>
              {brief.basedOn && (
                <p className="mt-3 border-t border-line pt-3 text-[12.5px] text-muted">
                  Based on {brief.basedOn.mentions} mentions in {days} days · net sentiment {brief.basedOn.netSentiment ?? '—'}
                </p>
              )}
            </Card>
          )}

          {brief.audiences.length > 0 && (
            <Card className="p-5">
              <h2 className="text-[15px] font-medium text-fg">Audiences <span className="text-[12px] font-normal text-faint">· estimates from coverage</span></h2>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {brief.audiences.map((a) => (
                  <div key={a.name} className="rounded-card border border-line p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-[14px] font-medium text-fg">{a.name}</h3>
                      <Badge variant="outline">Confidence: {a.confidence}</Badge>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{a.why}</p>
                    {a.channels.length > 0 && <p className="mt-2 text-[12px] text-brand-text">Channels: {a.channels.join(', ')}</p>}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {(brief.messages.length > 0 || brief.hooks.length > 0) && (
            <div className="grid gap-3 md:grid-cols-2">
              {brief.messages.length > 0 && (
                <Card className="p-5">
                  <h2 className="text-[15px] font-medium text-fg">Messages</h2>
                  <ul className="mt-2 grid list-disc gap-1.5 pl-4 text-[13.5px] leading-relaxed text-muted">
                    {brief.messages.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </Card>
              )}
              {brief.hooks.length > 0 && (
                <Card className="p-5">
                  <h2 className="text-[15px] font-medium text-fg">Hooks</h2>
                  <ul className="mt-2 grid list-disc gap-1.5 pl-4 text-[13.5px] leading-relaxed text-muted">
                    {brief.hooks.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </Card>
              )}
            </div>
          )}

          {brief.contentIdeas.length > 0 && (
            <Card className="p-5">
              <h2 className="text-[15px] font-medium text-fg">Content ideas</h2>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {brief.contentIdeas.map((it, i) => (
                  <div key={i} className="rounded-card border border-line p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="text-[14px] font-medium text-fg">{it.title}</h3>
                      <Badge variant="outline">{it.channel}</Badge>
                    </div>
                    {(it.format || it.angle) && <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{[it.format, it.angle].filter(Boolean).join(' · ')}</p>}
                    {it.basedOn && <p className="mt-1.5 text-[12px] text-faint">Based on: {it.basedOn}</p>}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {(brief.risks.length > 0 || brief.avoid.length > 0 || brief.nextSteps.length > 0) && (
            <div className="grid gap-3 md:grid-cols-3">
              {brief.risks.length > 0 && (
                <Card className="p-4">
                  <h2 className="text-[14px] font-medium text-fg">Risks</h2>
                  <ul className="mt-2 grid list-disc gap-1.5 pl-4 text-[13px] leading-relaxed text-muted">{brief.risks.map((m, i) => <li key={i}>{m}</li>)}</ul>
                </Card>
              )}
              {brief.avoid.length > 0 && (
                <Card className="p-4">
                  <h2 className="text-[14px] font-medium text-fg">Avoid</h2>
                  <ul className="mt-2 grid list-disc gap-1.5 pl-4 text-[13px] leading-relaxed text-muted">{brief.avoid.map((m, i) => <li key={i}>{m}</li>)}</ul>
                </Card>
              )}
              {brief.nextSteps.length > 0 && (
                <Card className="p-4">
                  <h2 className="text-[14px] font-medium text-fg">Next steps</h2>
                  <ul className="mt-2 grid list-disc gap-1.5 pl-4 text-[13px] leading-relaxed text-muted">{brief.nextSteps.map((m, i) => <li key={i}>{m}</li>)}</ul>
                </Card>
              )}
            </div>
          )}
        </div>
      )}

      <Card className="mt-5 p-4">
        <h2 className="text-[15px] font-medium text-fg">Draft a caption</h2>
        <p className="mt-0.5 text-[12.5px] text-muted">A draft to edit. Nothing is posted from the desk.</p>
        <form onSubmit={draftCaption} className="mt-3 grid gap-3 md:grid-cols-4">
          <label className="flex flex-col gap-1.5 text-[13px] text-muted md:col-span-2">
            Post title
            <Input value={capTitle} onChange={(e) => setCapTitle(e.target.value)} maxLength={200} placeholder="Example: Five ways to spot a scam SMS" />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] text-muted">
            Channel
            <Select value={capChannel} onValueChange={setCapChannel}>
              <SelectTrigger aria-label="Channel">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['linkedin', 'facebook', 'instagram', 'x', 'tiktok', 'youtube', 'threads', 'other'].map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] text-muted">
            Angle (optional)
            <Input value={capAngle} onChange={(e) => setCapAngle(e.target.value)} maxLength={300} placeholder="Plain, helpful tone" />
          </label>
          <div className="flex justify-end md:col-span-4">
            <Button type="submit" variant="outline" disabled={capBusy || !clientId || !capTitle.trim()}>
              {capBusy ? <RefreshCw className="size-4 animate-spin" aria-hidden /> : null}
              {capBusy ? 'Drafting…' : 'Draft caption'}
            </Button>
          </div>
        </form>
        {caption && <p className="mt-3 whitespace-pre-wrap rounded-control border border-line bg-bg p-3 text-[13.5px] leading-relaxed text-fg">{caption}</p>}
      </Card>
    </section>
  )
}
