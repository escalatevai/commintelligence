import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Ban, CircleAlert, MessageCircle, ShieldCheck, Sparkles, ThumbsUp } from 'lucide-react'

import { Badge, channelTone, riskTone } from '../components/Badge'
import { Button, ButtonLink } from '../components/Button'
import { Card, CardHeader } from '../components/Card'
import { Container } from '../components/Container'
import { Textarea } from '../components/Field'
import { Notice, Skeleton } from '../components/Misc'
import { ChannelRow, FusionScale, SentimentPill, sentimentColour, signed } from '../components/Score'
import { useToast } from '../components/Toast'
import { CHANNEL_LABEL, LANG_LABEL, RISK_LABEL, RISK_THRESHOLD } from '../data'
import type { Triage } from '../data'
import { patch } from '../lib/api'
import { useSignal } from '../lib/desk'
import { formatDateTime } from '../lib/format'
import { Link } from '../lib/router'
import { fuse, shareOfVoice } from '../shared/sentiment'
import { NotFound } from './NotFound'

/** One signal: the item, its tags, the fused sentiment with evidence, the risk flag and the desk's decision. */
export function Signal({ id }: { id: string }) {
  const { data, error, loading, reload } = useSignal(id)
  const toast = useToast()

  if (loading) {
    return (
      <Container wide className="py-8">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-6 h-40 w-full" />
      </Container>
    )
  }
  if (!data) return error && error.includes('No such signal') ? <NotFound /> : <NotFound />

  const { item: m, client, related, siblings, total } = data
  const f = fuse(siblings.map((x) => ({ channel: x.channel, score: x.tags.score })))
  const shown = m.risk.flag !== 'none' && m.risk.confidence >= RISK_THRESHOLD

  const decide = async (status: Triage['status']) => {
    try {
      await patch(`/api/coverage/${m.id}`, { status })
      toast(status === 'new' ? 'Decision cleared.' : status === 'escalated' ? 'Sent to the comms lead.' : 'Dismissed from the queue.')
      reload()
    } catch {
      toast('The desk could not save that decision.')
    }
  }

  return (
    <Container wide className="py-8">
      <Link href="/monitor" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg text-[14px] text-muted hover:text-fg">
        <ArrowLeft aria-hidden className="size-4" /> All coverage
      </Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-[720px]">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={channelTone[m.channel]}>{CHANNEL_LABEL[m.channel]}</Badge>
            <Badge>{LANG_LABEL[m.lang]}</Badge>
            {m.triage.status !== 'new' && <Badge tone={m.triage.status === 'escalated' ? 'amber' : 'neutral'} dot>{m.triage.status === 'escalated' ? 'Escalated' : 'Dismissed'}</Badge>}
          </div>
          <h1 className="mt-3 text-[30px] leading-tight font-normal tracking-[-0.025em]">{m.title}</h1>
          <p className="mt-1.5 text-[14.5px] text-muted">
            {m.outlet}, {formatDateTime(m.publishedAt)} · {client.name}
            {m.state && ` · ${m.state}`} · {(m.reach / 1000).toFixed(1)}k reach
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={`/drafts?client=${m.clientId}`} icon={<Sparkles className="size-4" />}>
            Draft a response
          </ButtonLink>
          {m.triage.status !== 'escalated' && (
            <Button variant="secondary" icon={<ThumbsUp className="size-4" />} onClick={() => void decide('escalated')}>
              Escalate
            </Button>
          )}
          {m.triage.status !== 'dismissed' && (
            <Button variant="ghost" icon={<Ban className="size-4" />} onClick={() => void decide('dismissed')}>
              Dismiss
            </Button>
          )}
          {m.triage.status !== 'new' && (
            <Button variant="ghost" onClick={() => void decide('new')}>
              Undo
            </Button>
          )}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid min-w-0 content-start gap-5">
          <Card className="p-6">
            <CardHeader title="What was said" sub={`Captured from ${m.outlet} in ${LANG_LABEL[m.lang]}. Text is stored as received.`} action={<a href={m.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13.5px] text-brand-text hover:underline">Open source<ArrowUpRight aria-hidden className="size-3.5" /></a>} />
            <blockquote className="mt-4 border-l-2 border-brand/40 pl-4 text-[16px] leading-relaxed text-fg">{m.excerpt}</blockquote>
            <dl className="mt-5 grid gap-2 text-[13.5px] text-muted sm:grid-cols-2">
              <div>
                <dt className="text-faint">Outlet</dt>
                <dd className="text-fg">{m.outlet}</dd>
              </div>
              <div>
                <dt className="text-faint">Published</dt>
                <dd className="text-fg">{formatDateTime(m.publishedAt)}</dd>
              </div>
              <div>
                <dt className="text-faint">Language</dt>
                <dd className="text-fg">{LANG_LABEL[m.lang]}</dd>
              </div>
              <div>
                <dt className="text-faint">Share of voice</dt>
                <dd className="text-fg">{shareOfVoice(siblings.length, total)}% of the desk</dd>
              </div>
            </dl>
          </Card>

          <Card className="p-6">
            <CardHeader title="Tags from the classifier" sub={m.indexed ? 'Attached on arrival and indexed for search.' : 'Attached on arrival.'} />
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone="info">{m.tags.sector}</Badge>
              <Badge tone={m.tags.sentiment === 'positive' ? 'brand' : m.tags.sentiment === 'negative' ? 'danger' : 'neutral'}>{m.tags.sentiment}</Badge>
              {m.tags.topics.map((t) => (
                <Badge key={t}>{t}</Badge>
              ))}
            </div>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-[12px] bg-surface-2 p-3 ring-1 ring-inset ring-line">
                <dt className="text-[12.5px] text-faint">Stakeholder audience</dt>
                <dd className="mt-0.5 text-[14.5px]">{m.tags.audience}</dd>
              </div>
              <div className="rounded-[12px] bg-surface-2 p-3 ring-1 ring-inset ring-line">
                <dt className="text-[12.5px] text-faint">Model score, this item</dt>
                <dd className="mt-0.5 flex items-center gap-2 text-[14.5px]">
                  <SentimentPill value={m.tags.score} />
                  <span className="text-faint">on a −100 to +100 scale</span>
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="p-6">
            <CardHeader title="Related coverage" sub={`${related.length} other items for ${client.name}`} />
            <ul className="mt-4 grid gap-2">
              {related.map((r) => (
                <li key={r.id} className="flex items-start gap-3 rounded-[12px] p-2 transition-colors hover:bg-white/4">
                  <Badge tone={channelTone[r.channel]} className="mt-0.5 h-5 text-[11.5px]">
                    {CHANNEL_LABEL[r.channel]}
                  </Badge>
                  <Link href={`/signals/${r.id}`} className="min-w-0 flex-1 text-[14.5px] text-fg hover:text-brand-text">
                    <span className="line-clamp-1">{r.title}</span>
                    <span className="block text-[12.5px] text-muted">
                      {r.outlet} · {formatDateTime(r.publishedAt)}
                    </span>
                  </Link>
                  <span className="shrink-0 text-[13.5px] tabular-nums" style={{ color: sentimentColour(r.tags.score) }}>
                    {signed(r.tags.score)}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="grid content-start gap-5">
          <Card className="p-6">
            <CardHeader title="Fused sentiment" sub={`${client.name}, all ${f.n} items, all channels`} action={<Badge tone="brand">Bayesian</Badge>} />
            <p className="mt-4 text-[52px] leading-none font-normal tracking-[-0.03em] tabular-nums" style={{ color: sentimentColour(f.mean) }}>
              {signed(f.mean)}
            </p>
            <p className="mt-1 text-[13.5px] text-muted tabular-nums">
              95% credible interval {signed(f.low)} to {signed(f.high)}
            </p>
            <FusionScale className="mt-5" mean={f.mean} low={f.low} high={f.high} />
            <p className="mt-4 text-[12.5px] leading-relaxed text-faint">
              Beta({f.alpha.toFixed(1)}, {f.beta.toFixed(1)}) with a neutral prior. News weighs 0.9, client WhatsApp 0.8, YouTube 0.5, Reddit 0.45.
            </p>
            <div className="mt-5 grid gap-3.5">
              {f.byChannel.map((c) => (
                <ChannelRow key={c.channel} label={CHANNEL_LABEL[c.channel]} mean={c.mean} n={c.n} />
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <CardHeader
              title="Risk flag"
              sub="Advisory only. A person makes the call."
              action={shown ? <Badge tone={riskTone[m.risk.flag]} dot>{RISK_LABEL[m.risk.flag]}</Badge> : <Badge tone="brand"><ShieldCheck aria-hidden className="size-3" /> Below threshold</Badge>}
            />
            <p className="mt-4 flex items-start gap-2 text-[14px] leading-relaxed text-muted">
              <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-faint" />
              {m.risk.flag === 'none'
                ? 'The classifier found nothing harmful in the text.'
                : shown
                  ? `Confidence ${Math.round(m.risk.confidence * 100)}% clears the ${Math.round(RISK_THRESHOLD * 100)}% threshold, so this flag is shown to the desk. It never blocks or triggers an action on its own.`
                  : `Confidence ${Math.round(m.risk.confidence * 100)}% is below the ${Math.round(RISK_THRESHOLD * 100)}% threshold, so the flag stays hidden from client reports.`}
            </p>
            <p className="mt-3 flex items-center gap-1.5 text-[13px] text-faint">
              <MessageCircle aria-hidden className="size-3.5" /> Judged on the text only, never on the sender.
            </p>
          </Card>

          <Card className="p-6">
            <TriageNote id={m.id} note={m.triage.note} onSaved={reload} />
          </Card>
        </div>
      </div>
      {error && (
        <Notice tone="error" className="mt-5">
          {error}
        </Notice>
      )}
    </Container>
  )
}

function TriageNote({ id, note, onSaved }: { id: string; note: string; onSaved: () => void }) {
  const toast = useToast()
  const [text, setText] = useState(note)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => setText(note), [id, note])
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (text.length > 2000) return setError('Keep notes under 2,000 characters.')
        setError('')
        setBusy(true)
        patch(`/api/coverage/${id}`, { note: text.trim() })
          .then(() => {
            toast('Note saved.')
            onSaved()
          })
          .catch(() => setError('The desk could not save the note.'))
          .finally(() => setBusy(false))
      }}
      className="grid gap-3"
    >
      <Textarea label="Desk note" value={text} onChange={(e) => setText(e.target.value)} placeholder="What does the client need to know before 5pm?" error={error} hint="Visible to everyone on the desk. Stored in D1." />
      <div className="flex justify-end">
        <Button type="submit" variant="secondary" disabled={text === note} loading={busy}>
          Save note
        </Button>
      </div>
    </form>
  )
}
