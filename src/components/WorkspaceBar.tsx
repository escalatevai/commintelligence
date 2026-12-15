import { Building2, FileText, Rss } from 'lucide-react'

import { DESK } from '../content'
import { cx } from '../lib/cx'
import { isCurrent, Link, useLocation } from '../lib/router'
import { Container } from './Container'

const TABS = [
  { label: 'Coverage', href: '/monitor', icon: FileText },
  { label: 'Drafts', href: '/drafts', icon: FileText },
  { label: 'Feeds', href: '/feeds', icon: Rss },
  { label: 'Clients', href: '/clients', icon: Building2 },
]

/** The desk's sub-navigation, shown above the app screens. */
export function WorkspaceBar() {
  const { path } = useLocation()
  return (
    <div className="border-b border-white/7 bg-surface/60">
      <Container wide className="flex items-center gap-2 overflow-x-auto py-2">
        <span className="mr-3 hidden shrink-0 items-center gap-2 text-[14px] text-muted md:inline-flex">
          <span aria-hidden className="grid size-6 place-items-center rounded-[7px] bg-brand/15 text-[12px] font-semibold text-brand-text">A</span>
          {DESK.workspace}
        </span>
        <nav aria-label="Desk" className="flex gap-1">
          {TABS.map((t) => {
            const on = isCurrent(t.href, path)
            return (
              <Link key={t.href} href={t.href} aria-current={on ? 'page' : undefined} className={cx('inline-flex h-10 shrink-0 items-center gap-2 rounded-[10px] px-3 text-[14.5px] transition-colors', on ? 'bg-white/8 text-fg' : 'text-muted hover:bg-white/5 hover:text-fg')}>
                <t.icon aria-hidden className={cx('size-4', on && 'text-brand-text')} />
                {t.label}
              </Link>
            )
          })}
        </nav>
        <span className="ml-auto hidden shrink-0 text-[12.5px] text-faint sm:inline">D1 · Workers AI · Vectorize</span>
      </Container>
    </div>
  )
}
