import { Plus, RefreshCw, Send } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, post } from '../lib/api'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Textarea } from '../components/ui/textarea'
import { EmptyNote, ErrorNote, LoadingRows, PageHead, day } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Pitch Board: pitches to journalists, target status and the coverage rate
   (GET, POST /api/pitches). A pitch becomes Covered when a person links the
   article that came from it. */

type Pitch = {
  id: string
  subject: string
  campaign?: string | null
  status: string
  sentAt?: number | null
  followupAt?: number | null
  createdAt: number
  contactName?: string | null
  contactOutlet?: string | null
  clientName?: string | null
  coverageTitle?: string | null
  coverageUrl?: string | null
}

type PitchData = {
  pitches: Pitch[]
  summary: { byStatus: Record<string, number>; sent: number; coverageRate: number | null; replyRate: number | null; followupsDue: number }
  statuses: string[]
}

const statusVariant = (s: string): 'positive' | 'negative' | 'warning' | 'default' | 'outline' =>
  s === 'Covered' ? 'positive' : s === 'Declined' ? 'negative' : s === 'Replied' ? 'warning' : s === 'Sent' ? 'default' : 'outline'

export function Pitches() {
  const { data, error, loading, reload } = useLoad<PitchData>('/api/pitches')
  const [open, setOpen] = useState(false)
  const [subject, setSubject] = useState('')
  const [campaign, setCampaign] = useState('')
  const [status, setStatus] = useState('Drafted')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState('')

  const pitches = data?.pitches ?? []
  const s = data?.summary

  const create = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setSaveError('')
    try {
      await post('/api/pitches', { subject, campaign: campaign || undefined, status, notes: notes || undefined })
      setSubject('')
      setCampaign('')
      setNotes('')
      setOpen(false)
      reload()
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not save the pitch.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <PageHead title="Pitch Board" sub="Pitches sent to the media, their status, and how many led to coverage. It records a person's work; it does not send email.">
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
        <Button type="button" onClick={() => setOpen((v) => !v)}>
          <Plus className="size-4" aria-hidden />
          New pitch
        </Button>
      </PageHead>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Sent" value={s ? s.sent : '—'} note="Pitches that went out" />
        <StatCard label="Coverage rate" value={s?.coverageRate != null ? `${s.coverageRate}%` : '—'} note="Covered as a share of sent" />
        <StatCard label="Reply rate" value={s?.replyRate != null ? `${s.replyRate}%` : '—'} note="Replied or covered" />
        <StatCard label="Follow-ups due" value={s ? s.followupsDue : '—'} note="Sent pitches with a due follow-up" />
      </div>

      {open && (
        <form onSubmit={create} className="mt-4 rounded-card border border-line bg-surface p-4">
          <h2 className="text-[15px] font-medium text-fg">New pitch</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-[13px] text-muted md:col-span-2">
              Subject
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} required maxLength={200} placeholder="Pitch angle in one line" />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Campaign (optional)
              <Input value={campaign} onChange={(e) => setCampaign(e.target.value)} maxLength={120} placeholder="Campaign name" />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Status
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger aria-label="Status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['Drafted', 'Sent', 'Replied', 'Declined'].map((x) => (
                    <SelectItem key={x} value={x}>
                      {x}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted md:col-span-2">
              Notes (optional)
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={1000} placeholder="Contact, angle, next step" />
            </label>
          </div>
          <ErrorNote message={saveError} />
          <div className="mt-3 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !subject.trim()}>
              <Send className="size-3.5" aria-hidden />
              {busy ? 'Saving…' : 'Save pitch'}
            </Button>
          </div>
          <p className="mt-2 text-[12px] text-faint">Link a contact and a client, change the status and add the article link in the full app.</p>
        </form>
      )}

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows />}

      {!loading && !error && data && pitches.length === 0 && (
        <EmptyNote icon={Send} title="No pitches yet." text="Add a pitch to track it from draft to coverage. Link contacts and coverage articles in the full app." />
      )}

      {pitches.length > 0 && (
        <div className="mt-4 grid gap-2">
          {pitches.map((p) => (
            <Card key={p.id} className="p-4 transition-colors hover:border-line-strong">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h2 className="text-[15px] font-medium text-fg">{p.subject}</h2>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {[p.contactName && `${p.contactName}${p.contactOutlet ? `, ${p.contactOutlet}` : ''}`, p.clientName, p.campaign, `created ${day(p.createdAt)}`].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <Badge variant={statusVariant(p.status)}>{p.status}</Badge>
              </div>
              {(p.followupAt || p.coverageTitle) && (
                <p className="mt-2 text-[12.5px] text-muted">
                  {p.followupAt ? `Follow-up: ${day(p.followupAt)}` : ''}
                  {p.followupAt && p.coverageTitle ? ' · ' : ''}
                  {p.coverageTitle ? (
                    <>
                      Coverage:{' '}
                      {p.coverageUrl ? (
                        <a href={p.coverageUrl} target="_blank" rel="noreferrer" className="text-brand-text hover:underline">
                          {p.coverageTitle}
                        </a>
                      ) : (
                        p.coverageTitle
                      )}
                    </>
                  ) : null}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}
