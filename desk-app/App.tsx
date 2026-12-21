import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Activity, BarChart3, BellRing, BookOpen, Building2, CalendarDays, ClipboardCheck, Contact, FileText, FolderKanban, FolderOpen, ImageOff, Layers, Lightbulb,
  LogOut, MapPin, Megaphone, Mic, Newspaper, Radio, Rss, Scale, Scissors, ScrollText, SearchCheck, Send, Settings as SettingsIcon, ShieldAlert, ShieldCheck, History,
  Ellipsis, Siren, Sparkles, Target, TrendingUp, UserPlus, Users, ScanFace, Files, CalendarClock, Plug,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { ApiError, get, post } from './lib/api'
import { Button } from './components/ui/button'
import { Input } from './components/ui/input'
import { Approvals } from './pages/Approvals'
import { Audio } from './pages/Audio'
import { Audit } from './pages/Audit'
import { Calendar } from './pages/Calendar'
import { CampaignPerf } from './pages/CampaignPerf'
import { Campaigns } from './pages/Campaigns'
import { Cases } from './pages/Cases'
import { ClaimCheck } from './pages/ClaimCheck'
import { ScrapeHistory } from './pages/ScrapeHistory'
import { Clients } from './pages/Clients'
import { Clippings } from './pages/Clippings'
import { Competitors } from './pages/Competitors'
import { Contacts } from './pages/Contacts'
import { Coverage } from './pages/Coverage'
import { Drafts } from './pages/Drafts'
import { Feeds } from './pages/Feeds'
import { Guide } from './pages/Guide'
import { Ideas } from './pages/Ideas'
import { ImageCheck } from './pages/ImageCheck'
import { FaceCheck } from './pages/FaceCheck'
import { BatchReview } from './pages/BatchReview'
import { Rechecks } from './pages/Rechecks'
import { Integrations } from './pages/Integrations'
import { Indicators } from './pages/Indicators'
import { LiveFeed } from './pages/LiveFeed'
import { Methodology } from './pages/Methodology'
import { Newsroom } from './pages/Newsroom'
import { Objectives } from './pages/Objectives'
import { Pitches } from './pages/Pitches'
import { R3 } from './pages/R3'
import { Regions } from './pages/Regions'
import { Reports } from './pages/Reports'
import { Reputation } from './pages/Reputation'
import { Risk } from './pages/Risk'
import { Scenario } from './pages/Scenario'
import { Sectors } from './pages/Sectors'
import { Settings } from './pages/Settings'
import { Team } from './pages/Team'
import { Today } from './pages/Today'

/* The desk shell: header, sidebar, content. Every screen reads the
   commintelligence Pages Functions with the signed-in session cookie. */

type Me =
  | { authenticated: false }
  | { authenticated: true; user: { id: string; name?: string | null; email: string }; org: { id: string; name: string }; role: string }

type Section =
  | 'today' | 'livefeed' | 'coverage' | 'clippings' | 'feeds' | 'reports'
  | 'clients' | 'drafts' | 'campaigns' | 'approvals' | 'calendar' | 'campaignperf' | 'competitors' | 'ideas' | 'pitches' | 'contacts' | 'newsroom'
  | 'regions' | 'sectors' | 'audio' | 'imagecheck' | 'face' | 'batch' | 'claim' | 'rechecks' | 'scrapehistory' | 'cases' | 'risk' | 'scenario' | 'r3' | 'reputation'
  | 'objectives' | 'indicators' | 'guide' | 'methodology'
  | 'team' | 'settings' | 'audit' | 'integrations'

type NavItem = { key: Section; label: string; icon: LucideIcon }

const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: 'Monitor',
    items: [
      { key: 'today', label: 'Today', icon: BellRing },
      { key: 'livefeed', label: 'Real-Time Feed', icon: Radio },
      { key: 'coverage', label: 'Coverage', icon: Newspaper },
      { key: 'clippings', label: 'Clippings', icon: Scissors },
      { key: 'feeds', label: 'Feeds', icon: Rss },
      { key: 'reports', label: 'Reports', icon: BarChart3 },
    ],
  },
  {
    group: 'Plan & Create',
    items: [
      { key: 'clients', label: 'Clients', icon: Building2 },
      { key: 'drafts', label: 'Drafts', icon: FileText },
      { key: 'campaigns', label: 'Campaigns', icon: FolderKanban },
      { key: 'approvals', label: 'Approvals', icon: ClipboardCheck },
      { key: 'calendar', label: 'Content Calendar', icon: CalendarDays },
      { key: 'campaignperf', label: 'Campaign Performance', icon: TrendingUp },
      { key: 'competitors', label: 'Competitors', icon: Users },
      { key: 'ideas', label: 'Audience & Ideas', icon: Lightbulb },
      { key: 'pitches', label: 'Pitch Board', icon: Send },
      { key: 'contacts', label: 'Media List', icon: Contact },
      { key: 'newsroom', label: 'Newsroom', icon: Megaphone },
    ],
  },
  {
    group: 'Analyse & Verify',
    items: [
      { key: 'regions', label: 'Regional Map', icon: MapPin },
      { key: 'sectors', label: 'Sector Analysis', icon: Layers },
      { key: 'audio', label: 'Audio Coverage', icon: Mic },
      { key: 'imagecheck', label: 'Image Check', icon: ImageOff },
      { key: 'face', label: 'Face & Expression', icon: ScanFace },
      { key: 'batch', label: 'Batch Review', icon: Files },
      { key: 'claim', label: 'Claim Check', icon: SearchCheck },
      { key: 'rechecks', label: 'Scheduled Re-checks', icon: CalendarClock },
      { key: 'scrapehistory', label: 'Scrape History', icon: History },
      { key: 'cases', label: 'Case Files', icon: FolderOpen },
      { key: 'risk', label: 'Risk Summary', icon: ShieldAlert },
      { key: 'scenario', label: 'Scenario Planner', icon: Siren },
      { key: 'r3', label: '3R Watch', icon: Scale },
      { key: 'reputation', label: 'Reputation Monitor', icon: ShieldCheck },
    ],
  },
  {
    group: 'Measure',
    items: [
      { key: 'objectives', label: 'Objectives & Report', icon: Target },
      { key: 'indicators', label: 'Outcomes & Impact', icon: Activity },
      { key: 'guide', label: 'AMEC Guide', icon: Sparkles },
      { key: 'methodology', label: 'Methodology', icon: BookOpen },
    ],
  },
  {
    group: 'Workspace',
    items: [
      { key: 'team', label: 'Members & Invites', icon: UserPlus },
      { key: 'settings', label: 'Settings', icon: SettingsIcon },
      { key: 'integrations', label: 'SIEM & Webhooks', icon: Plug },
      { key: 'audit', label: 'Audit Log', icon: ScrollText },
    ],
  },
]


/** The phone tab bar: the first four groups get a tab, Workspace and sign out live under More. */
const TABS: { group: string; label: string; icon: LucideIcon }[] = [
  { group: 'Monitor', label: 'Monitor', icon: Radio },
  { group: 'Plan & Create', label: 'Plan', icon: FolderKanban },
  { group: 'Analyse & Verify', label: 'Verify', icon: ShieldCheck },
  { group: 'Measure', label: 'Measure', icon: Target },
]
const groupOf = (key: Section) => NAV.find((g) => g.items.some((i) => i.key === key))!

function Wordmark() {
  return (
          <span className="flex items-baseline gap-1 text-[22px] font-medium tracking-[-0.01em] text-[#5f6368]">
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


  const screen = () => {
    switch (section) {
      case 'today':
        return <Today />
      case 'livefeed':
        return <LiveFeed />
      case 'coverage':
        return <Coverage />
      case 'clippings':
        return <Clippings />
      case 'feeds':
        return <Feeds />
      case 'reports':
        return <Reports />
      case 'drafts':
        return <Drafts />
      case 'campaigns':
        return <Campaigns />
      case 'approvals':
        return <Approvals />
      case 'calendar':
        return <Calendar />
      case 'campaignperf':
        return <CampaignPerf />
      case 'competitors':
        return <Competitors />
      case 'ideas':
        return <Ideas />
      case 'pitches':
        return <Pitches />
      case 'contacts':
        return <Contacts />
      case 'newsroom':
        return <Newsroom />
      case 'regions':
        return <Regions />
      case 'sectors':
        return <Sectors />
      case 'audio':
        return <Audio />
      case 'imagecheck':
        return <ImageCheck />
      case 'face':
        return <FaceCheck />
      case 'batch':
        return <BatchReview />
      case 'rechecks':
        return <Rechecks />
      case 'integrations':
        return <Integrations />
      case 'claim':
        return <ClaimCheck />
      case 'scrapehistory':
        return <ScrapeHistory />
      case 'cases':
        return <Cases />
      case 'risk':
        return <Risk />
      case 'scenario':
        return <Scenario />
      case 'r3':
        return <R3 />
      case 'reputation':
        return <Reputation />
      case 'objectives':
        return <Objectives />
      case 'indicators':
        return <Indicators />
      case 'guide':
        return <Guide />
      case 'methodology':
        return <Methodology />
      case 'team':
        return <Team />
      case 'settings':
        return <Settings />
      case 'audit':
        return <Audit />
      default:
        return <Clients />
    }
  }

  return (
    <div className="min-h-screen bg-bg text-fg">
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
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

      <div className="mx-auto flex max-w-[1440px] gap-6 px-4 pb-24 pt-6 sm:px-6 lg:pb-6">
        <aside className="hidden w-[224px] shrink-0 lg:block">
          <nav aria-label="Desk" className="sticky top-[88px] max-h-[calc(100vh-108px)] overflow-y-auto pb-6 pr-1">
            {NAV.map((group) => (
              <div key={group.group}>
                <p className="px-4 pb-1 pt-4 text-[11px] font-medium uppercase tracking-[0.08em] text-faint first:pt-0">{group.group}</p>
                <div className="flex flex-col gap-0.5">
                  {group.items.map((item) => {
                    const on = item.key === section
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setSection(item.key)}
                        aria-current={on ? 'page' : undefined}
                        className={
                          on
                            ? 'flex h-10 items-center gap-3 rounded-full bg-[#e8f0fe] px-4 text-left text-[13.5px] font-medium text-[#1967d2]'
                            : 'flex h-10 items-center gap-3 rounded-full px-4 text-left text-[13.5px] text-muted transition-colors hover:bg-[#f1f3f4] hover:text-fg'
                        }
                      >
                        <item.icon className={on ? 'size-4 shrink-0 text-brand-text' : 'size-4 shrink-0'} aria-hidden />
                        {item.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden" role="navigation" aria-label="Screens in this section">
            {groupOf(section).items.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setSection(item.key)}
                aria-current={item.key === section ? 'page' : undefined}
                className={
                                      item.key === section
                      ? 'inline-flex h-10 shrink-0 items-center rounded-full border border-transparent bg-[#e8f0fe] px-4 text-[14px] font-medium text-[#1967d2]'
                      : 'inline-flex h-10 shrink-0 items-center rounded-full border border-line px-4 text-[14px] text-muted'
                }
              >
                {item.label}
              </button>
            ))}
          </div>

          {screen()}
        </main>
      </div>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {TABS.map((t) => {
          const on = groupOf(section).group === t.group
          return (
            <button
              key={t.group}
              type="button"
              onClick={() => (on ? window.scrollTo({ top: 0, behavior: 'smooth' }) : setSection(NAV.find((g) => g.group === t.group)!.items[0].key))}
              aria-current={on ? 'page' : undefined}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-1 text-[11.5px] ${on ? 'text-brand-text' : 'text-muted'}`}
            >
              <t.icon className="size-5" aria-hidden />
              {t.label}
            </button>
          )
        })}
        <button
          type="button"
          onClick={() => setMenu(true)}
          aria-haspopup="dialog"
          className={`flex min-h-[58px] flex-col items-center justify-center gap-1 text-[11.5px] ${groupOf(section).group === 'Workspace' ? 'text-brand-text' : 'text-muted'}`}
        >
          <Ellipsis className="size-5" aria-hidden />
          More
        </button>
      </nav>

      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="More">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-black/60" onClick={() => setMenu(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-line bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong" aria-hidden />
            <div className="flex flex-col">
              {NAV.find((g) => g.group === 'Workspace')!.items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setSection(item.key)
                    setMenu(false)
                  }}
                  className="flex h-12 items-center gap-3 rounded-control px-3 text-[15px] text-fg"
                >
                  <item.icon className="size-5 text-muted" aria-hidden />
                  {item.label}
                </button>
              ))}
              <button type="button" onClick={signOut} className="flex h-12 items-center gap-3 rounded-control px-3 text-[15px] text-fg">
                <LogOut className="size-5 text-muted" aria-hidden />
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
