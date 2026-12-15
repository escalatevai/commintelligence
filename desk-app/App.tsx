import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { BarChart3, Building2, ClipboardCheck, FileText, FolderKanban, LogOut, Newspaper, Rss, Scissors, ShieldCheck } from 'lucide-react'

import { ApiError, get, post } from './lib/api'
import { Button } from './components/ui/button'
import { Input } from './components/ui/input'
import { Approvals } from './pages/Approvals'
import { Campaigns } from './pages/Campaigns'
import { Clients } from './pages/Clients'
import { Clippings } from './pages/Clippings'
import { Coverage } from './pages/Coverage'
import { Drafts } from './pages/Drafts'
import { Feeds } from './pages/Feeds'
import { Reports } from './pages/Reports'

/* The desk shell: header, sidebar, content. Every screen reads the
   commintelligence Pages Functions with the signed-in session cookie. */

type Me =
  | { authenticated: false }
  | { authenticated: true; user: { id: string; name?: string | null; email: string }; org: { id: string; name: string }; role: string }

type Section = 'clients' | 'coverage' | 'clippings' | 'drafts' | 'campaigns' | 'approvals' | 'feeds' | 'reports'

const NAV = [
  { key: 'clients', label: 'Clients', icon: Building2 },
  { key: 'coverage', label: 'Coverage', icon: Newspaper },
  { key: 'clippings', label: 'Clippings', icon: Scissors },
  { key: 'drafts', label: 'Drafts', icon: FileText },
  { key: 'campaigns', label: 'Campaigns', icon: FolderKanban },
  { key: 'approvals', label: 'Approvals', icon: ClipboardCheck },
  { key: 'feeds', label: 'Feeds', icon: Rss },
  { key: 'reports', label: 'Reports', icon: BarChart3 },
] as const satisfies readonly { key: Section; label: string; icon: unknown }[]

function Wordmark() {
  return (
    <span className="flex items-baseline gap-1 text-[22px] font-semibold tracking-[-0.02em] text-fg">
      PR<span className="text-brand-text">V</span>AiL
    </span>
  )
}

function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [mode, setMode] = useState<'password' | 'admin'>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passcode, setPasscode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const switchMode = (next: 'password' | 'admin') => {
    setMode(next)
    setError('')
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (mode === 'admin') {
        await post('/api/auth/admin', { passcode })
      } else {
        await post('/api/auth/login', { email, password })
      }
      onSignedIn()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign in.')
    } finally {
      setBusy(false)
    }
  }

  const field = 'h-11 px-3.5 text-[15px]'
  const admin = mode === 'admin'

  return (
    <div className="grid min-h-screen place-items-center px-5">
      <div className="w-full max-w-[420px] rounded-card border border-line bg-surface p-7 shadow-float">
        <Wordmark />
        <h1 className="mt-5 text-[24px] font-medium tracking-[-0.01em] text-fg">{admin ? 'Admin access' : 'Sign in to the desk'}</h1>
        <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
          {admin ? 'Enter the admin passcode. This device is remembered for 30 days.' : 'Use the account your organisation gave you.'}
        </p>
        <form className="mt-6 flex flex-col gap-4" onSubmit={submit}>
          {admin ? (
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Passcode
              <Input
                className={field}
                type="password"
                inputMode="numeric"
                autoComplete="off"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
              />
            </label>
          ) : (
            <>
              <label className="flex flex-col gap-1.5 text-[13px] text-muted">
                Email
                <Input className={field} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="flex flex-col gap-1.5 text-[13px] text-muted">
                Password
                <Input className={field} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
            </>
          )}
          {error && (
            <p role="alert" className="rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-[13.5px] text-danger">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" disabled={busy} className="mt-1 h-11 w-full text-[15px]">
            {busy ? 'Signing in…' : admin ? 'Enter' : 'Sign in'}
          </Button>
        </form>
        <button
          type="button"
          onClick={() => switchMode(admin ? 'password' : 'admin')}
          className="mt-4 text-[13px] text-muted underline-offset-4 hover:text-fg hover:underline"
        >
          {admin ? 'Sign in with email' : 'Admin passcode'}
        </button>
      </div>
    </div>
  )
}

export function App() {
  const [me, setMe] = useState<Me | null>(null)
  const [section, setSection] = useState<Section>('clients')
  const [menu, setMenu] = useState(false)

  const load = useCallback(() => {
    get<Me>('/api/auth/me')
      .then(setMe)
      .catch(() => setMe({ authenticated: false }))
  }, [])

  useEffect(load, [load])

  if (!me) {
    return (
      <div className="grid min-h-screen place-items-center text-[14px] text-muted" aria-busy="true">
        Loading the desk…
      </div>
    )
  }
  if (!me.authenticated) return <SignIn onSignedIn={load} />

  const signOut = async () => {
    try {
      await post('/api/auth/logout')
    } finally {
      setMe({ authenticated: false })
    }
  }

  const active = NAV.find((n) => n.key === section)!

  const screen = () => {
    switch (section) {
      case 'coverage':
        return <Coverage />
      case 'clippings':
        return <Clippings />
      case 'drafts':
        return <Drafts />
      case 'campaigns':
        return <Campaigns />
      case 'approvals':
        return <Approvals />
      case 'feeds':
        return <Feeds />
      case 'reports':
        return <Reports />
      default:
        return <Clients />
    }
  }

  return (
    <div className="min-h-screen bg-bg text-fg">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[64px] max-w-[1440px] items-center gap-4 px-4 sm:px-6">
          <Wordmark />
          <span className="hidden h-5 w-px bg-line-strong sm:block" />
          <span className="hidden text-[13.5px] text-muted sm:block">{me.org.name}</span>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] text-muted sm:inline-flex">
              <ShieldCheck className="size-3.5 text-brand-text" aria-hidden />
              {me.role}
            </span>
            <Button type="button" variant="ghost" onClick={signOut}>
              <LogOut className="size-4" aria-hidden />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] gap-6 px-4 py-6 sm:px-6">
        <aside className="hidden w-[212px] shrink-0 lg:block">
          <nav aria-label="Desk" className="sticky top-[88px] flex flex-col gap-1">
            {NAV.map((item) => {
              const on = item.key === section
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSection(item.key)}
                  aria-current={on ? 'page' : undefined}
                  className={
                    on
                      ? 'flex h-10 items-center gap-2.5 rounded-control bg-brand/12 px-3 text-[14.5px] text-fg'
                      : 'flex h-10 items-center gap-2.5 rounded-control px-3 text-[14.5px] text-muted transition-colors hover:bg-white/5 hover:text-fg'
                  }
                >
                  <item.icon className={on ? 'size-4 text-brand-text' : 'size-4'} aria-hidden />
                  {item.label}
                </button>
              )
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mb-4 flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMenu((v) => !v)}
              className="inline-flex h-9 items-center rounded-control border border-line bg-surface px-3 text-[13.5px] text-fg"
              aria-expanded={menu}
            >
              {active.label}
            </button>
            {menu && (
              <div className="flex flex-wrap gap-1">
                {NAV.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setSection(item.key)
                      setMenu(false)
                    }}
                    className="rounded-control border border-line px-2.5 py-1.5 text-[12.5px] text-muted"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {screen()}
        </main>
      </div>
    </div>
  )
}
