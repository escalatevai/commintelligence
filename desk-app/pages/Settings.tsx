import { ArrowUpRight, Building2, RefreshCw } from 'lucide-react'

import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { ErrorNote, LoadingRows, PageHead, day } from '../components/Bits'
import { useLoad } from '../lib/useLoad'

/* Settings: the organisation's name, plan and your role (GET /api/org).
   Security, brand voice, API keys, webhooks and data export stay in the
   full app so one place owns those changes. */

type Org = { id: string; name: string; plan: string | null; trialEndsAt?: number | null; role: string }

export function Settings() {
  const { data, error, loading, reload } = useLoad<Org>('/api/org')
  const o = data

  return (
    <section>
      <PageHead title="Settings" sub="Your organisation on this workspace. Account security, brand voice, keys, webhooks and data export are managed in the full app.">
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
        <Button type="button" asChild>
          <a href="/workspace/" target="_top">
            Open the full app
            <ArrowUpRight className="size-3.5" aria-hidden />
          </a>
        </Button>
      </PageHead>

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows count={2} />}

      {o && (
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <Card className="p-5">
            <div className="flex items-center gap-2 text-faint">
              <Building2 className="size-4" aria-hidden />
              <span className="text-[12px] uppercase tracking-[0.08em]">Organisation</span>
            </div>
            <h2 className="mt-2 text-[20px] font-medium text-fg">{o.name}</h2>
            <p className="mt-1 text-[13px] text-muted">Your role: {o.role}</p>
            <p className="mt-0.5 text-[12.5px] text-faint">Workspace ID: {o.id}</p>
          </Card>
          <Card className="p-5">
            <p className="text-[12px] uppercase tracking-[0.08em] text-faint">Plan</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-[20px] font-medium capitalize text-fg">{o.plan ?? 'Trial'}</span>
              {o.trialEndsAt ? <Badge variant="warning">Trial ends {day(o.trialEndsAt)}</Badge> : null}
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">Your plan sets the client limit, AI requests and data windows. Billing and plan changes are handled by your account owner in the full app.</p>
          </Card>
        </div>
      )}

      <Card className="mt-3 p-5">
        <h2 className="text-[15px] font-medium text-fg">In the full app</h2>
        <ul className="mt-2 grid list-disc gap-1.5 pl-4 text-[13.5px] leading-relaxed text-muted">
          <li>Organisation name, brand voice, and the public newsroom address</li>
          <li>Email, password, two-factor sign-in, sessions and API keys</li>
          <li>Webhooks, WhatsApp alerts, data export and account removal</li>
        </ul>
        <a href="/workspace/" target="_top" className="mt-3 inline-flex items-center gap-1 text-[13.5px] text-brand-text hover:underline">
          Open the full app
          <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
      </Card>
    </section>
  )
}
