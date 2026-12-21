import { Contact, Plus, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, post } from '../lib/api'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import { EmptyNote, ErrorNote, LoadingRows, PageHead } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Media List: journalists and outlets (GET, POST /api/contacts). The list
   is private to the organisation. Do-not-contact flags are respected. */

type ContactRow = {
  id: string
  name: string
  outlet?: string | null
  email?: string | null
  beat?: string | null
  notes?: string | null
  doNotContact?: number | boolean
  pitches?: number
  covered?: number
  location?: string | null
  languages?: string | null
}

export function Contacts() {
  const { data, error, loading, reload } = useLoad<{ contacts: ContactRow[]; max: number }>('/api/contacts')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [outlet, setOutlet] = useState('')
  const [email, setEmail] = useState('')
  const [beat, setBeat] = useState('')
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState('')

  const contacts = data?.contacts ?? []
  const q = query.trim().toLowerCase()
  const shown = contacts.filter((c) => !q || `${c.name} ${c.outlet ?? ''} ${c.beat ?? ''} ${c.email ?? ''}`.toLowerCase().includes(q))
  const dnc = contacts.filter((c) => Boolean(c.doNotContact)).length

  const create = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setSaveError('')
    try {
      await post('/api/contacts', { name, outlet: outlet || undefined, email: email || undefined, beat: beat || undefined })
      setName('')
      setOutlet('')
      setEmail('')
      setBeat('')
      setOpen(false)
      reload()
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not save the contact.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <PageHead title="Media List" sub="Journalists and outlets this organisation works with. The list is private to your organisation.">
        <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, outlet, beat" aria-label="Search contacts" className="w-[230px]" />
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
        <Button type="button" onClick={() => setOpen((v) => !v)}>
          <Plus className="size-4" aria-hidden />
          New contact
        </Button>
      </PageHead>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <StatCard label="Contacts" value={data ? contacts.length : '—'} note={data ? `Limit ${data.max}` : undefined} />
        <StatCard label="Do not contact" value={contacts.length ? dnc : '—'} note="Respect this flag" />
        <StatCard label="With email" value={contacts.length ? contacts.filter((c) => c.email).length : '—'} note="Reachable by email" />
      </div>

      {open && (
        <form onSubmit={create} className="mt-4 rounded-card border border-line bg-surface p-4">
          <h2 className="text-[15px] font-medium text-fg">New contact</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Name
              <Input value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Outlet
              <Input value={outlet} onChange={(e) => setOutlet(e.target.value)} maxLength={120} />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Email
              <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" maxLength={254} />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Beat
              <Input value={beat} onChange={(e) => setBeat(e.target.value)} maxLength={120} placeholder="Banking, politics, tech" />
            </label>
          </div>
          <ErrorNote message={saveError} />
          <div className="mt-3 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !name.trim()}>
              {busy ? 'Saving…' : 'Add contact'}
            </Button>
          </div>
          <p className="mt-2 text-[12px] text-faint">This screen lists contacts. CSV import, source notes, do-not-contact and editing are not available here yet.</p>
        </form>
      )}

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows />}

      {!loading && !error && data && shown.length === 0 && (
        <EmptyNote icon={Contact} title={contacts.length ? 'No contact matches that search.' : 'No contacts yet.'} text={contacts.length ? 'Clear the search to see all contacts.' : 'This desk lists contacts. There is no form to add one here yet.'} />
      )}

      {shown.length > 0 && (
        <div className="mt-4">
          <Table>
            <TableHeader>
              <TableRow className="border-0">
                <TableHead>Name</TableHead>
                <TableHead>Outlet</TableHead>
                <TableHead>Beat</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="text-right">Pitches</TableHead>
                <TableHead>Flags</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="text-fg">{c.name}</TableCell>
                  <TableCell className="text-muted">{c.outlet || '—'}</TableCell>
                  <TableCell className="text-muted">{c.beat || '—'}</TableCell>
                  <TableCell className="text-muted">{c.email ? <a href={`mailto:${c.email}`} className="hover:text-fg hover:underline">{c.email}</a> : '—'}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted">{c.pitches ?? 0}{c.covered ? ` (${c.covered} covered)` : ''}</TableCell>
                  <TableCell>{c.doNotContact ? <Badge variant="negative">Do not contact</Badge> : <span className="text-faint">—</span>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  )
}
