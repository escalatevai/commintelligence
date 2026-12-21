import { Building2, RefreshCw } from 'lucide-react'

import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { ErrorNote, LoadingRows, PageHead, day } from '../components/Bits'
import { useLoad } from '../lib/useLoad'

/* Settings: the organisation's name, plan and your role (GET /api/org). */

type Org = { id: string; name: string; plan: string | null; trialEndsAt?: number | null; role: string }

export function Settings() {
  const { data, error, loading, reload } = useLoad<Org>('/api/org')
  const o = data

  return (
    <section>
      <PageHead title="Settings" sub="Your organisation on this workspace.">
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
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
            <p className="mt-2 text-[13px] leading-relaxed text-muted">Your plan sets the client limit, AI requests and data windows.</p>
          </Card>
        </div>
      )}
    </section>
  )
}
