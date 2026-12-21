import {
  ArrowRight,
  ClipboardList,
  FileText,
  Image,
  LayoutDashboard,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  Video,
} from 'lucide-react'

import { LogoMark } from './Logo'
import { cx } from '../lib/cx'

// A still of the desk: overview cards, recent checks and the evidence guide.
// The sample data shows how findings are labelled: firm, supporting or AI opinion.

const navItems = [
  { label: 'Overview', icon: LayoutDashboard, active: true },
  { label: 'Clients', icon: Users, active: false },
  { label: 'Image Check', icon: Image, active: false },
  { label: 'Content Risk', icon: FileText, active: false },
  { label: 'Video & Audio', icon: Video, active: false },
  { label: 'Case Files', icon: ClipboardList, active: false },
  { label: 'Re-checks', icon: RefreshCw, active: false },
]

const stats = [
  { label: 'Checks this week', value: '24', note: '+6 on last week' },
  { label: 'Open cases', value: '3', note: '2 need a source' },
  { label: 'Evidence items', value: '12', note: '4 firm · 6 signals · 2 AI' },
]

const checks = [
  {
    icon: Image,
    title: 'Image Check',
    file: 'banner.jpg',
    note: 'Provenance found · C2PA',
    badge: 'Firm evidence',
    tone: 'good',
  },
  {
    icon: Video,
    title: 'Video & Audio',
    file: 'press-clip.mp4',
    note: '3 sampled frames · text at 00:12',
    badge: 'AI opinion',
    tone: 'note',
  },
  {
    icon: FileText,
    title: 'Content Risk Check',
    file: 'statement.txt',
    note: '2 manipulation signals',
    badge: 'Supporting',
    tone: 'watch',
  },
] as const

const badgeTone: Record<string, string> = {
  good: 'bg-good-bg text-good',
  watch: 'bg-watch-bg text-watch',
  note: 'bg-surface-3 text-accent-2',
}

const levels = [
  { level: 'Firm evidence', body: 'Valid Content Credential or a second source.', tone: 'good' },
  { level: 'Supporting signals', body: 'Metadata, generator or camera data.', tone: 'watch' },
  { level: 'AI opinion', body: 'A labelled estimate, never proof.', tone: 'note' },
] as const

export function DashboardMock() {
  return (
    <div className="depth relative w-full overflow-hidden rounded-window bg-surface text-left shadow-glow">
      {/* Window bar */}
      <div className="flex h-12 items-center gap-3 border-b border-line px-4">
        <div className="flex items-center gap-1.5" aria-hidden>
          <span className="round size-2.5 bg-line-strong" />
          <span className="round size-2.5 bg-line-strong" />
          <span className="round size-2.5 bg-line-strong" />
        </div>
        <div className="ml-1 flex items-center gap-2">
          <LogoMark className="h-4" />
          <span className="text-[13px] font-semibold">PRVAIL Desk</span>
        </div>
        <div className="mx-auto hidden h-8 w-full max-w-xs items-center gap-2 rounded-full bg-surface-2 px-3 text-[12px] text-faint sm:flex">
          <Search className="size-3.5" />
          Search clients, cases and checks
        </div>
        <span className="ml-auto inline-flex size-7 items-center justify-center rounded-full bg-surface-3 text-[11px] font-medium text-accent-2 sm:ml-0">
          AK
        </span>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden w-[176px] shrink-0 flex-col gap-0.5 border-r border-line bg-bg p-2.5 md:flex">
          {navItems.map((item) => (
            <span
              key={item.label}
              className={cx(
                'flex items-center gap-2.5 rounded-full px-3 py-2 text-[12px]',
                item.active ? 'bg-surface-3 font-medium text-accent-2' : 'text-muted',
              )}
            >
              <item.icon className="size-3.5 shrink-0" />
              {item.label}
            </span>
          ))}
        </aside>

        {/* Main area */}
        <div className="min-w-0 flex-1 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[16px] font-semibold tracking-[-0.01em]">Verification overview</p>
              <p className="mt-0.5 text-[11.5px] text-faint">Sample view · Monday, 21 December</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-watch-bg px-3 py-1 text-[11px] font-medium text-watch">
              <ShieldCheck className="size-3" />
              AI-assisted, not proof
            </span>
          </div>

          {/* Stats */}
          <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
            {stats.map((stat) => (
              <div key={stat.label} className="min-w-0 rounded-card-sm border border-line bg-bg p-2.5 sm:p-3">
                <p className="text-[10.5px] leading-tight text-muted sm:text-[11px] sm:leading-snug">
                  {stat.label}
                </p>
                <p className="mt-1 text-[20px] font-semibold leading-none tracking-[-0.02em] sm:text-[26px]">
                  {stat.value}
                </p>
                <p className="mt-1.5 hidden text-[10.5px] text-faint sm:block">{stat.note}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[1.45fr_1fr]">
            {/* Recent checks */}
            <div className="min-w-0 rounded-card-sm border border-line p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[12.5px] font-medium">Recent checks</p>
                <span className="text-[11px] text-faint">View all</span>
              </div>
              <ul className="mt-2 divide-y divide-line">
                {checks.map((check) => (
                  <li key={check.title} className="flex items-center gap-2.5 py-2.5 sm:gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-card-sm bg-surface-2 text-muted">
                      <check.icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-medium leading-snug">{check.title}</p>
                      <p className="truncate text-[11px] text-faint">
                        {check.file} · {check.note}
                      </p>
                    </div>
                    <span
                      className={cx(
                        'shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-medium sm:text-[10px]',
                        badgeTone[check.tone],
                      )}
                    >
                      {check.badge}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Evidence guide */}
            <div className="min-w-0 rounded-card-sm border border-line bg-bg p-3.5">
              <p className="text-[12.5px] font-medium">What counts as evidence</p>
              <ul className="mt-2.5 flex flex-col gap-2.5">
                {levels.map((l) => (
                  <li key={l.level} className="flex items-start gap-2">
                    <span
                      className={cx(
                        'mt-1.5 size-1.5 shrink-0 rounded-full',
                        l.tone === 'good'
                          ? 'bg-good'
                          : l.tone === 'watch'
                            ? 'bg-warn-dot'
                            : 'bg-accent',
                      )}
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-medium leading-snug">{l.level}</p>
                      <p className="text-[11px] leading-snug text-muted">{l.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-accent">
                Open the full guide <ArrowRight className="size-3" />
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
