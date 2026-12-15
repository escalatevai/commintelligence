import { useCallback, useEffect, useState } from 'react'
import { Check, RefreshCw, RotateCcw, X } from 'lucide-react'

import { ApiError, get, patch } from '../lib/api'
import { StatCard } from '../components/StatCard'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Label } from '../components/ui/label'
import { Textarea } from '../components/ui/textarea'

/* Approvals, on the commintelligence Functions:
     GET   /api/approvals         requests with every step, who waits and whether you may decide
     PATCH /api/approvals?id=...  { decision, comment? }   your step only
   Only the named approver of the current step can decide. */

type Step = {
  stepOrder: number
  approverId: string
  approverName: string | null
  status: string
  comment: string | null
  decidedAt: number | null
}

type Approval = {
  id: string
  campaignName: string | null
  title: string
  body: string | null
  status: string
  requestedByName: string | null
  createdAt: number
  steps: Step[]
  awaitingUserId: string | null
  canDecide: boolean
}

const DECISIONS = ['approved', 'changes_requested', 'rejected'] as const
type Decision = (typeof DECISIONS)[number]

const statusVariant: Record<string, 'positive' | 'negative' | 'default' | 'muted'> = {
  pending: 'positive',
  approved: 'positive',
  changes_requested: 'default',
  rejected: 'negative',
  cancelled: 'muted',
}

const label = (s: string) => s.replace('_', ' ')

const when = (ts: number | null) =>
  ts ? new Date(ts * 1000).toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''

export function Approvals() {
  const [rows, setRows] = useState<Approval[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [note, setNote] = useState<{ id: string; decision: Decision } | null>(null)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState('')
  const [actionError, setActionError] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    get<{ approvals: Approval[] }>('/api/approvals')
      .then((d) => setRows(d.approvals ?? []))
      .catch((err: unknown) => setError(err instanceof ApiError ? err.message : 'Could not load the approvals.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  const decide = async (id: string, decision: Decision, text?: string) => {
    setBusy(id)
    setActionError('')
    try {
      await patch(`/api/approvals?id=${encodeURIComponent(id)}`, { decision, comment: text || undefined })
      setNote(null)
      setComment('')
      load()
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Could not save the decision.')
    } finally {
      setBusy('')
    }
  }

  const pending = rows.filter((r) => r.status === 'pending')
  const mine = pending.filter((r) => r.canDecide)
  const others = pending.length - mine.length
  const closed = rows.length - pending.length

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-medium tracking-[-0.02em] text-fg">Approvals</h1>
          <p className="mt-1 text-[14px] text-muted">Requests that wait for a person to say yes, or to ask for a change.</p>
        </div>
        <Button type="button" variant="outline" onClick={load}>
          <RefreshCw className={loading ? 'size-3.5 animate-spin' : 'size-3.5'} aria-hidden /> Refresh
        </Button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Waiting on you" value={loading && !rows.length ? '—' : mine.length} note="Your step is current" />
        <StatCard label="Waiting on others" value={loading && !rows.length ? '—' : others} note="A different approver" />
        <StatCard label="Closed" value={loading && !rows.length ? '—' : closed} note="Decided or cancelled" />
        <StatCard label="All requests" value={loading && !rows.length ? '—' : rows.length} note="Newest first" />
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-[13.5px] text-danger">
          {error}
        </p>
      )}
      {actionError && (
        <p role="alert" className="mt-4 rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-[13.5px] text-danger">
          {actionError}
        </p>
      )}

      {!loading && !rows.length && !error && (
        <Card className="mt-4 p-6 text-center">
          <p className="text-[14.5px] text-fg">Nothing is waiting for a decision.</p>
          <p className="mt-1 text-[13px] text-muted">A request is raised with a draft, or on a campaign, in the full app.</p>
        </Card>
      )}

      <ul className="mt-4 grid gap-2">
        {rows.map((a) => {
          const current = a.steps.find((s) => s.status === 'pending') ?? null
          const waiting = current?.approverName || (a.awaitingUserId ? 'a member' : 'nobody')
          return (
            <li key={a.id}>
              <Card className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={statusVariant[a.status] ?? 'default'}>{label(a.status)}</Badge>
                      {a.campaignName && <Badge>{a.campaignName}</Badge>}
                    </div>
                    <h2 className="mt-1.5 text-[15px] font-medium leading-snug text-fg">{a.title}</h2>
                    <p className="mt-1 text-[12.5px] text-muted">
                      {[a.requestedByName || 'A member', when(a.createdAt)].filter(Boolean).join(' · ')}
                      {a.status === 'pending' && current ? ` · step ${current.stepOrder} of ${a.steps.length}, waiting on ${waiting}` : ''}
                    </p>
                    {a.body && <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-relaxed text-muted">{a.body}</p>}
                  </div>
                  {a.canDecide && (
                    <div className="flex shrink-0 flex-wrap gap-1.5">
                      <Button type="button" size="sm" disabled={busy === a.id} onClick={() => decide(a.id, 'approved')}>
                        <Check className="size-3.5" aria-hidden /> Approve
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setNote({ id: a.id, decision: 'changes_requested' })
                          setComment('')
                        }}
                      >
                        <RotateCcw className="size-3.5" aria-hidden /> Ask for a change
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          setNote({ id: a.id, decision: 'rejected' })
                          setComment('')
                        }}
                      >
                        <X className="size-3.5" aria-hidden /> Reject
                      </Button>
                    </div>
                  )}
                </div>

                {note?.id === a.id && (
                  <div className="mt-3 rounded-control border border-line bg-surface-2 p-3">
                    <Label>
                      What must change? A comment is required.
                      <Textarea maxLength={1000} className="min-h-[74px]" value={comment} onChange={(e) => setComment(e.target.value)} />
                    </Label>
                    <div className="mt-2 flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={busy === a.id || !comment.trim()}
                        onClick={() => decide(a.id, note.decision, comment.trim())}
                      >
                        {busy === a.id ? 'Saving…' : note.decision === 'rejected' ? 'Send the rejection' : 'Send the change request'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setNote(null)
                          setComment('')
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}

                <ol className="mt-3 flex flex-wrap gap-2 text-[12px]">
                  {a.steps.map((s) => (
                    <li key={s.stepOrder} className="rounded-control border border-line bg-surface-2 px-2.5 py-1 text-muted">
                      <span className="text-faint">{s.stepOrder}.</span> {s.approverName || 'A member'} · {label(s.status)}
                      {s.comment ? ` · “${s.comment.slice(0, 60)}”` : ''}
                    </li>
                  ))}
                </ol>
              </Card>
            </li>
          )
        })}
      </ul>

      <p className="mt-4 text-[12px] text-faint">
        Only the approver of the current step can decide, not even an owner on their behalf. Source: /api/approvals
      </p>
    </section>
  )
}
