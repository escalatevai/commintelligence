import { RefreshCw, UserPlus, Users } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, del, post } from '../lib/api'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { ErrorNote, LoadingRows, PageHead, day } from '../components/Bits'
import { StatCard } from '../components/StatCard'
import { useLoad } from '../lib/useLoad'

/* Members & Invites: who is in the organisation and who has an open
   invitation (GET, POST, DELETE /api/team). Only an owner can invite or
   remove people. A viewer is read-only. */

type Member = { id: string; name?: string | null; email: string; role: string; verified: boolean; isYou: boolean }
type Invite = { id: string; email: string; role: string; createdAt: number; expiresAt: number }
type TeamData = { members: Member[]; invites: Invite[]; canManage: boolean; emailEnabled: boolean; maxMembers: number }

export function Team() {
  const { data, error, loading, reload } = useLoad<TeamData>('/api/team')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('member')
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [inviteLink, setInviteLink] = useState('')
  const [done, setDone] = useState('')

  const members = data?.members ?? []
  const invites = data?.invites ?? []

  const invite = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setSaveError('')
    setInviteLink('')
    setDone('')
    try {
      const out = await post<Record<string, unknown>>('/api/team', { email: email.trim(), role })
      const link = typeof out.link === 'string' ? out.link : typeof out.inviteUrl === 'string' ? out.inviteUrl : ''
      setInviteLink(link)
      setDone(out.sent ? `Invitation email sent to ${email.trim()}.` : `Invitation created for ${email.trim()}.`)
      setEmail('')
      reload()
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not create the invitation.')
    } finally {
      setBusy(false)
    }
  }

  const cancelInvite = async (id: string) => {
    setSaveError('')
    try {
      await del(`/api/team?inviteId=${id}`)
      reload()
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not cancel the invitation.')
    }
  }

  return (
    <section>
      <PageHead title="Members & Invites" sub="People in this organisation and their roles: owner, member or read-only viewer.">
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <StatCard label="Members" value={data ? members.length : '—'} note={data ? `Limit ${data.maxMembers}` : undefined} />
        <StatCard label="Owners" value={data ? members.filter((m) => m.role === 'owner').length : '—'} note="Full control" />
        <StatCard label="Open invites" value={data ? invites.length : '—'} note="Waiting to join" />
      </div>

      <ErrorNote message={saveError || error} />

      {data?.canManage && (
        <form onSubmit={invite} className="mt-4 rounded-card border border-line bg-surface p-4">
          <h2 className="text-[15px] font-medium text-fg">Invite a person</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_150px_auto]">
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Email
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@organisation.com" />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Role
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger aria-label="Role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="viewer">Viewer (read-only)</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <div className="flex items-end">
              <Button type="submit" disabled={busy || !email.trim()} className="w-full">
                <UserPlus className="size-4" aria-hidden />
                {busy ? 'Sending…' : 'Invite'}
              </Button>
            </div>
          </div>
          {done && <p className="mt-3 rounded-control border border-brand/30 bg-brand/10 px-3 py-2 text-[13px] text-brand-text">{done}</p>}
          {inviteLink && (
            <p className="mt-2 break-all rounded-control border border-line bg-bg px-3 py-2 text-[12.5px] text-muted">
              Invite link (share it directly if email does not arrive): <span className="text-fg">{inviteLink}</span>
            </p>
          )}
          <p className="mt-2 text-[12px] text-faint">
            {data.emailEnabled ? 'The invitation is emailed with a link that lasts 7 days.' : 'Outbound email is not set up, so share the invite link directly.'} Owners are promoted after the person joins. Changing roles and removing people are not available on this screen yet.
          </p>
        </form>
      )}

      {loading && !data && <LoadingRows />}

      {members.length > 0 && (
        <>
          <h2 className="mt-5 text-[12px] uppercase tracking-[0.08em] text-faint">Members · {members.length}</h2>
          <div className="mt-2 grid gap-2">
            {members.map((m) => (
              <Card key={m.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-[14.5px] text-fg">
                    {m.name || m.email} {m.isYou && <span className="text-[12px] text-faint">(you)</span>}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-muted">{m.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  {!m.verified && <Badge variant="warning">Email not verified</Badge>}
                  <Badge variant={m.role === 'owner' ? 'positive' : m.role === 'viewer' ? 'outline' : 'default'}>{m.role}</Badge>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {invites.length > 0 && (
        <>
          <h2 className="mt-5 text-[12px] uppercase tracking-[0.08em] text-faint">Open invitations · {invites.length}</h2>
          <div className="mt-2 grid gap-2">
            {invites.map((i) => (
              <Card key={i.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-[14.5px] text-fg">{i.email}</p>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    {i.role} · invited {day(i.createdAt)} · expires {day(i.expiresAt)}
                  </p>
                </div>
                {data?.canManage && (
                  <Button type="button" size="sm" variant="outline" onClick={() => cancelInvite(i.id)}>
                    Cancel invite
                  </Button>
                )}
              </Card>
            ))}
          </div>
        </>
      )}

      {data && members.length === 1 && invites.length === 0 && !data.canManage && (
        <p className="mt-4 flex items-start gap-1.5 text-[12.5px] text-faint">
          <Users className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          You are not an owner, so you can see the team but cannot invite or remove people.
        </p>
      )}
    </section>
  )
}
