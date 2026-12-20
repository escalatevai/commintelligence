import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Check, Clipboard, FileText, Plus, ShieldCheck, Sparkles, ThumbsUp, Trash2 } from 'lucide-react'

import { Badge } from '../components/Badge'
import { Button, IconButton } from '../components/Button'
import { Card, CardHeader } from '../components/Card'
import { Container } from '../components/Container'
import { Input, Select, Switch, Textarea } from '../components/Field'
import { EmptyState, Notice, Skeleton } from '../components/Misc'
import { useToast } from '../components/Toast'
import { BRIEF_STARTERS, LANGS, LANG_LABEL } from '../data'
import type { DraftItem, Lang } from '../data'
import { ApiError, del, patch, post } from '../lib/api'
import { useClients, useDrafts } from '../lib/desk'
import { formatDateTime, plural } from '../lib/format'
import { useLocation } from '../lib/router'
import { validateDraft } from '../shared/validate'
import type { Errors } from '../shared/validate'

/** The drafting desk: a brief goes to Workers AI, the draft and its variants go to D1. */
export function Drafts() {
  const { search } = useLocation()
  const { data: clientData } = useClients()
  const { data, error, loading, reload } = useDrafts()
  const toast = useToast()
  const clients = clientData?.clients ?? []
  const drafts = data?.drafts ?? []

  const [form, setForm] = useState<{ clientId: string; brief: string; language: Lang; variants: number; holding: boolean; external: boolean; approvers: string }>({
    clientId: '',
    brief: '',
    language: 'en',
    variants: 2,
    holding: true,
    external: false,
    approvers: '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (form.clientId || !clients.length) return
    const wanted = new URLSearchParams(search).get('client')
    const pick = clients.find((c) => c.id === wanted) ?? clients[0]!
    setForm((f) => ({ ...f, clientId: pick.id }))
  }, [clients, search, form.clientId])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const approverIds = form.external ? form.approvers.split(/[\s,;]+/).filter(Boolean) : []
    const payload = { clientId: form.clientId, brief: form.brief, language: form.language, variants: Number(form.variants), holding: form.holding, external: form.external, approverIds }
    const v = validateDraft(payload)
    setErrors(v.ok ? {} : v.errors)
    if (!v.ok) return
    setBusy(true)
    setFormError('')
    try {
      const r = await post<{ draft: DraftItem; model: string }>('/api/drafts', payload)
      toast(r.model === 'workers-ai' ? 'Draft written by Workers AI and saved to D1.' : 'Draft saved. Workers AI was not reachable, so the template wrote it.')
      setForm((f) => ({ ...f, brief: '', approvers: '' }))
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

  const approve = async (id: string) => {
    try {
      await patch(`/api/drafts/${id}`, { status: 'approved' })
      toast('Marked approved by you.')
      reload()
    } catch {
      toast('The desk could not approve that draft.')
    }
  }

  const remove = async (id: string) => {
    try {
      await del(`/api/drafts/${id}`)
      toast('Draft deleted.')
      reload()
    } catch {
      toast('The desk could not delete that draft.')
    }
  }

  const selected = clients.find((c) => c.id === form.clientId)

  return (
    <Container wide className="py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] leading-tight font-normal tracking-[-0.025em]">Drafts</h1>
          <p className="mt-1 text-[15px] text-muted">Brief the desk, keep the variants, and let the approvals stay visible.</p>
        </div>
        <p className="text-[13.5px] text-muted">{plural(drafts.length, 'saved draft')}</p>
      </div>

      {error && (
        <Notice tone="error" title="Drafts did not load" className="mt-5" action={<Button size="sm" variant="secondary" onClick={reload}>Retry</Button>}>
          {error}
        </Notice>
      )}

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Card className="p-6">
          <form onSubmit={submit} noValidate className="grid gap-5">
            <CardHeader title="New draft" sub="Workers AI writes in the client's brand voice; the row is saved in D1." />
            <Select label="Client" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} error={errors.clientId} hint={selected?.brandVoice}>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>

            <div>
              <div className="mb-2 flex flex-wrap gap-2">
                {BRIEF_STARTERS.map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => setForm({ ...form, brief: b.brief })}
                    className="inline-flex h-8 items-center rounded-[8px] bg-white/6 px-2.5 text-[12.5px] text-muted hover:bg-white/10 hover:text-fg"
                  >
                    <Plus aria-hidden className="mr-1 size-3" /> {b.label}
                  </button>
                ))}
              </div>
              <Textarea label="Brief" value={form.brief} onChange={(e) => setForm({ ...form, brief: e.target.value })} placeholder="Confirm the refund message is fake, name the official channel, ask people not to share the link." error={errors.brief} hint="Facts only. The desk will not add speculation." />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Select label="Language" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value as Lang })} error={errors.language}>
                {LANGS.map((l) => (
                  <option key={l} value={l}>
                    {LANG_LABEL[l]}
                  </option>
                ))}
              </Select>
              <Select label="Variants" value={String(form.variants)} onChange={(e) => setForm({ ...form, variants: Number(e.target.value) })} error={errors.variants}>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            </div>

            <Switch label="Holding statement: calm, non-committal, no liability" checked={form.holding} onChange={(v) => setForm({ ...form, holding: v })} />
            <Switch label="Treat as external: needs named approvers" checked={form.external} onChange={(v) => setForm({ ...form, external: v })} />

            {form.external && <Input label="Approver emails" value={form.approvers} onChange={(e) => setForm({ ...form, approvers: e.target.value })} placeholder="farah@agency.example, daniel@client.example" error={errors.approverIds} hint="Separate with commas. The draft stays pending until each one approves." />}

            {formError && <Notice tone="error">{formError}</Notice>}
            <div className="flex justify-end gap-2 border-t pt-5">
              <Button variant="ghost" onClick={() => setForm({ ...form, brief: '', approvers: '' })}>
                Clear
              </Button>
              <Button type="submit" loading={busy} icon={<Sparkles className="size-4" />} disabled={!form.clientId}>
                Write draft
              </Button>
            </div>
          </form>
        </Card>

        <div className="grid gap-4">
          <h2 className="text-[17px] font-medium">Saved</h2>
          {loading ? (
            <Skeleton className="h-40 w-full" />
          ) : drafts.length === 0 ? (
            <EmptyState icon={<FileText className="size-5" />} title="No drafts yet" body="Write one on the left, or start from a signal so the brief is built from the coverage." />
          ) : (
            drafts.map((d) => (
              <DraftCard
                key={d.id}
                draft={d}
                clientName={clients.find((c) => c.id === d.clientId)?.name ?? d.clientId}
                onApprove={() => void approve(d.id)}
                onDelete={() => void remove(d.id)}
              />
            ))
          )}
        </div>
      </div>
    </Container>
  )
}

function DraftCard({ draft, clientName, onApprove, onDelete }: { draft: DraftItem; clientName: string; onApprove: () => void; onDelete: () => void }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft.text)
      toast('Draft copied.')
    } catch {
      toast('Copy is blocked here. Select the text instead.')
    }
  }
  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-[16.5px] font-medium">{clientName}</h3>
          <p className="text-[13px] text-muted">
            {draft.holding ? 'Holding statement' : 'Response'} · {LANG_LABEL[draft.language] ?? draft.language} · {formatDateTime(draft.createdAt)} · {draft.model === 'workers-ai' ? 'AI' : 'template'}
          </p>
        </div>
        <Badge tone={draft.status === 'approved' ? 'brand' : draft.status === 'pending' ? 'amber' : 'neutral'} dot>
          {draft.status === 'pending' ? 'Pending approval' : draft.status === 'approved' ? 'Approved' : 'Draft'}
        </Badge>
      </div>

      <p className="mt-3 line-clamp-3 text-[14px] leading-relaxed text-muted">{draft.text}</p>
      {open &&
        draft.variants.slice(1).map((v, i) => (
          <p key={i} className="mt-3 rounded-[10px] bg-surface-2 p-3 text-[13.5px] leading-relaxed text-muted ring-1 ring-inset ring-line">
            <span className="block text-[12px] text-faint">Variant {i + 2}</span>
            {v}
          </p>
        ))}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" icon={<Check className="size-3.5" />} onClick={onApprove} disabled={draft.status === 'approved'}>
          Approve
        </Button>
        {draft.variants.length > 1 && (
          <Button variant="ghost" size="sm" onClick={() => setOpen((o) => !o)}>
            {open ? 'Hide' : `Show ${draft.variants.length - 1} more`}
          </Button>
        )}
        <Button variant="ghost" size="sm" icon={<Clipboard className="size-3.5" />} onClick={copy}>
          Copy
        </Button>
        <IconButton size="sm" label="Delete draft" className="ml-auto" onClick={onDelete}>
          <Trash2 className="size-4" />
        </IconButton>
      </div>

      {draft.external && (
        <p className="mt-3 flex items-start gap-1.5 text-[12.5px] text-faint">
          <ShieldCheck aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          {draft.approvers.length ? `Approvers: ${draft.approvers.join(', ')}. Not final until each one approves.` : 'External draft with no approvers named.'}
        </p>
      )}
      {draft.status === 'pending' && (
        <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-amber">
          <ThumbsUp aria-hidden className="size-3.5" /> Waiting on the first approver.
        </p>
      )}
    </Card>
  )
}
