import { useState } from 'react'
import type { FormEvent } from 'react'
import { Check, Clock, MessageCircle, MapPin, ShieldCheck } from 'lucide-react'

import { Badge } from '../components/Badge'
import { Button, ButtonLink } from '../components/Button'
import { Card, CardHeader } from '../components/Card'
import { Container } from '../components/Container'
import { Input } from '../components/Field'
import { EmptyState, Notice, Skeleton } from '../components/Misc'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import type { Client } from '../data'
import { ApiError, post } from '../lib/api'
import { useClients } from '../lib/desk'
import { formatDateTime } from '../lib/format'
import { validatePairing } from '../shared/validate'
import type { Errors } from '../shared/validate'

type PairResponse = { ok: true; client: Client; pairingCode: string; expiresAt: string }

/** Clients: sector, home state, brand voice and the client WhatsApp pairing. Rows live in D1. */
export function Clients() {
  const { data, error, loading, reload } = useClients()
  const [target, setTarget] = useState<Client | null>(null)
  const [phoneNumberId, setPhoneNumberId] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const toast = useToast()

  const clients = data?.clients ?? []
  const stats = data?.stats ?? {}
  const total = clients.reduce((n, c) => n + (stats[c.id]?.items ?? 0), 0)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!target) return
    const v = validatePairing({ clientId: target.id, phoneNumberId })
    setErrors(v.ok ? {} : v.errors)
    if (!v.ok) return
    setBusy(true)
    setFormError('')
    try {
      const r = await post<PairResponse>(`/api/clients/${target.id}/pair`, { phoneNumberId })
      toast(`Pairing started for ${target.name}. Send code ${r.pairingCode} from the client line.`)
      setPhoneNumberId('')
      setTarget(null)
      reload()
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields)
        setFormError(Object.keys(err.fields).length ? '' : err.message)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <Container wide className="py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] leading-tight font-normal tracking-[-0.025em]">Clients</h1>
          <p className="mt-1 text-[15px] text-muted">{clients.length} clients in D1. Home state pins the map and the coverage default.</p>
        </div>
        <ButtonLink href="/drafts" variant="secondary">
          Write a draft
        </ButtonLink>
      </div>

      {error && (
        <Notice tone="error" title="The client list did not load" className="mt-5" action={<Button size="sm" variant="secondary" onClick={reload}>Retry</Button>}>
          {error}
        </Notice>
      )}

      {loading ? (
        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      ) : clients.length === 0 ? (
        <EmptyState className="mt-8" icon={<MessageCircle className="size-5" />} title="No clients yet" body="Apply the seed migration, or insert a client in D1." />
      ) : (
        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {clients.map((c) => {
            const s = stats[c.id] ?? { items: 0, whatsapp: 0 }
            const paired = c.whatsapp.status === 'paired'
            return (
              <Card key={c.id} className="flex flex-col p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-[19px] font-medium">{c.name}</h2>
                    <p className="text-[13.5px] text-muted">{c.sector}</p>
                  </div>
                  <Badge tone={paired ? 'brand' : 'neutral'} dot>
                    {paired ? 'Paired' : 'Unpaired'}
                  </Badge>
                </div>

                <p className="mt-3 flex items-center gap-1.5 text-[13.5px] text-muted">
                  <MapPin aria-hidden className="size-3.5" /> Home state: {c.homeState}
                </p>

                <p className="mt-4 text-[14px] leading-relaxed text-muted">
                  <span className="text-faint">Brand voice: </span>
                  {c.brandVoice}
                </p>

                <ul className="mt-3 grid gap-1.5">
                  {c.objectives.map((o) => (
                    <li key={o} className="flex items-start gap-2 text-[13.5px] text-fg">
                      <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-brand-text" /> {o}
                    </li>
                  ))}
                </ul>

                <dl className="mt-4 flex gap-4 text-[13px] text-muted">
                  <div>
                    <dt className="text-faint">Items</dt>
                    <dd className="tabular-nums text-fg">{s.items}</dd>
                  </div>
                  <div>
                    <dt className="text-faint">WhatsApp</dt>
                    <dd className="tabular-nums text-fg">{s.whatsapp}</dd>
                  </div>
                  <div>
                    <dt className="text-faint">Share of voice</dt>
                    <dd className="tabular-nums text-fg">{total ? Math.round((s.items / total) * 100) : 0}%</dd>
                  </div>
                </dl>
                {c.name.trim().toLowerCase() === 'linkedin' && (
                  <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
                    Bluesky screen: {s.linkedinCompany ?? 0} company posts in coverage; {s.linkedinLinkOnly ?? 0} link-only, {s.linkedinPlatform ?? 0} platform-use, and {s.linkedinIncidental ?? 0} incidental matches kept out.
                  </p>
                )}

                <div className="mt-auto pt-5">
                  {paired ? (
                    <div className="rounded-[12px] bg-surface-2 p-3 text-[13px] ring-1 ring-inset ring-line">
                      <p className="flex items-center gap-1.5 text-fg">
                        <ShieldCheck aria-hidden className="size-3.5 text-brand-text" /> Receive-only
                      </p>
                      <p className="mt-1 font-mono text-[12px] text-muted">Phone number ID {c.whatsapp.phoneNumberId}</p>
                      {c.whatsapp.pairedAt && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-faint">
                          <Clock aria-hidden className="size-3" /> {formatDateTime(c.whatsapp.pairedAt)}
                        </p>
                      )}
                    </div>
                  ) : (
                    <Button
                      variant="secondary"
                      className="w-full"
                      icon={<MessageCircle className="size-4" />}
                      onClick={() => {
                        setTarget(c)
                        setErrors({})
                        setFormError('')
                      }}
                    >
                      Pair WhatsApp
                    </Button>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Card className="mt-6 p-6">
        <CardHeader title="What pairing stores" sub="The same rule for every client." />
        <ul className="mt-4 grid gap-2 text-[14px] text-muted sm:grid-cols-2">
          {[
            'Minimised message text, time and direction only.',
            'No phone numbers and no WhatsApp IDs, ever.',
            '14-day retention, then deleted.',
            'No access token stored: the connection is receive-only.',
          ].map((t) => (
            <li key={t} className="flex items-start gap-2">
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-text" /> {t}
            </li>
          ))}
        </ul>
      </Card>

      <Modal
        open={!!target}
        onClose={() => setTarget(null)}
        title={`Pair ${target?.name ?? ''} WhatsApp`}
        description="Enter the phone number ID from Meta for Developers. We show a code; the client sends it from their business line."
      >
        <form onSubmit={submit} noValidate className="grid gap-4">
          <Input label="Phone number ID" value={phoneNumberId} onChange={(e) => setPhoneNumberId(e.target.value)} placeholder="109384756210384" error={errors.phoneNumberId} hint="Digits only, from the WhatsApp Business account." inputMode="numeric" />
          {formError && <Notice tone="error">{formError}</Notice>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              Start pairing
            </Button>
          </div>
        </form>
      </Modal>
    </Container>
  )
}
