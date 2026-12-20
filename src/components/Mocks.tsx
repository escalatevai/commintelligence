import type { ReactNode, RefObject } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Badge, channelTone, riskTone } from './Badge'
import { Check, CircleAlert, ShieldCheck } from 'lucide-react'

import { CHANNEL_LABEL, LANG_LABEL, RISK_LABEL } from '../data'
import type { Mention } from '../data'
import { cx } from '../lib/cx'
import { fuse, pct } from '../shared/sentiment'
import { ChannelRow, FusionScale, Meter, sentimentColour } from './Score'
import { useReducedMotion } from '../lib/useReducedMotion'

/*
  Live product mocks for the landing page. They are a fixed sample of the desk,
  not the database, so the marketing page renders before any API call.
*/
const SAMPLE: Mention[] = [
  {
    id: 's-1', clientId: 'c-kembara', channel: 'whatsapp', outlet: 'Client WhatsApp, 41 forwards',
    title: '“Kembara refund link” circulating in customer groups',
    excerpt: 'A forwarded message tells customers a RM180 service fee will be refunded through a link that asks for a card number.',
    url: '', lang: 'ms', publishedAt: '2026-12-14T03:45:00Z', reach: 9800,
    tags: { sector: 'Retail banking', score: -0.78, sentiment: 'negative', audience: 'Retail customers', topics: ['scam', 'refund'] },
    risk: { flag: 'scam', confidence: 0.94 },
  },
  {
    id: 's-2', clientId: 'c-kembara', channel: 'news', outlet: 'The Star',
    title: 'Bank warns customers of fake “account suspended” SMS',
    excerpt: 'Kembara Bank has asked customers to ignore text messages that link to a lookalike site and demand a one-time password.',
    url: '', lang: 'en', publishedAt: '2026-12-14T01:10:00Z', reach: 184000,
    tags: { sector: 'Retail banking', score: -0.2, sentiment: 'negative', audience: 'Customers and regulators', topics: ['fraud', 'otp'] },
    risk: { flag: 'impersonation', confidence: 0.88 },
  },
  {
    id: 's-3', clientId: 'c-sinar', channel: 'news', outlet: 'Astro Awani',
    title: 'Pemulihan bekalan elektrik di Terengganu dipercepat',
    excerpt: 'Kerja pemulihan melibatkan 42 krew dan tiga pencawang mudah alih.',
    url: '', lang: 'ms', publishedAt: '2026-12-14T05:40:00Z', reach: 73000,
    tags: { sector: 'Energy and utilities', score: 0.58, sentiment: 'positive', audience: 'East coast residents', topics: ['restoration'] },
    risk: { flag: 'none', confidence: 0.09 },
  },
  {
    id: 's-4', clientId: 'c-nusa', channel: 'news', outlet: 'Sinar Harian',
    title: 'Pesakit rungut bil klinik naik tanpa notis',
    excerpt: 'Beberapa pesakit mendakwa caj konsultasi di sebuah klinik swasta meningkat minggu lalu tanpa pemberitahuan awal.',
    url: '', lang: 'ms', publishedAt: '2026-12-13T02:40:00Z', reach: 61000,
    tags: { sector: 'Private healthcare', score: -0.61, sentiment: 'negative', audience: 'Patients', topics: ['billing'] },
    risk: { flag: 'none', confidence: 0.08 },
  },
  {
    id: 's-5', clientId: 'c-sinar', channel: 'whatsapp', outlet: 'Client WhatsApp, 23 messages',
    title: 'Kedai owners ask about compensation for a two-day outage',
    excerpt: 'Several shop owners ask whether Sinar will credit bills after the weekend outage.',
    url: '', lang: 'ms', publishedAt: '2026-12-14T06:25:00Z', reach: 4300,
    tags: { sector: 'Energy and utilities', score: -0.48, sentiment: 'negative', audience: 'Small businesses', topics: ['compensation'] },
    risk: { flag: 'none', confidence: 0.14 },
  },
]

const bank = SAMPLE.filter((m) => m.clientId === 'c-kembara')

/** A window frame with traffic lights and a title. */
export function Window({ title, children, className, right }: { title: string; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <div className={cx('depth relative overflow-hidden rounded-window bg-surface shadow-float', className)}>
      <div className="flex h-11 items-center gap-3 border-b bg-surface-2/80 px-4">
        <span aria-hidden className="flex gap-1.5">
          <span className="round size-2.5 rounded-full bg-white/15" />
          <span className="round size-2.5 rounded-full bg-white/15" />
          <span className="round size-2.5 rounded-full bg-white/15" />
        </span>
        <span className="min-w-0 flex-1 truncate text-[13px] text-muted">{title}</span>
        {right}
      </div>
      {children}
    </div>
  )
}

function useVisible(ref: RefObject<HTMLDivElement | null>) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting))
    if (ref.current) io.observe(ref.current)
    return () => io.disconnect()
  }, [ref])
  return visible
}

/** Coverage arriving one row at a time, with the tag that came with it. */
export function CoverageMock() {
  const ref = useRef<HTMLDivElement>(null)
  const visible = useVisible(ref)
  const reduce = useReducedMotion()
  const [n, setN] = useState(reduce ? SAMPLE.length : 1)
  useEffect(() => {
    if (!visible || n >= SAMPLE.length) return
    const id = window.setTimeout(() => setN((x) => x + 1), 1200)
    return () => window.clearTimeout(id)
  }, [n, visible])
  return (
    <div ref={ref}>
      <Window title="Coverage · this morning" right={<Badge tone="brand" dot>Live</Badge>}>
        <ul className="divide-y divide-white/6">
          {SAMPLE.slice(0, n).map((m) => (
            <li key={m.id} className="animate-pop px-4 py-3 text-left">
              <div className="flex items-center gap-2">
                <Badge tone={channelTone[m.channel]} className="h-5 text-[11.5px]">
                  {CHANNEL_LABEL[m.channel]}
                </Badge>
                <span className="min-w-0 flex-1 truncate text-[13px] text-muted">
                  {m.outlet} · {LANG_LABEL[m.lang]}
                </span>
                <span className="text-[13px] font-medium tabular-nums" style={{ color: sentimentColour(m.tags.score) }}>
                  {pct(m.tags.score)}
                </span>
              </div>
              <p className="mt-1 line-clamp-1 text-[14.5px] text-fg">{m.title}</p>
              {m.risk.flag !== 'none' && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12.5px]">
                  <Badge tone={riskTone[m.risk.flag]} className="h-5 text-[11.5px]">
                    <CircleAlert aria-hidden className="size-3" />
                    {RISK_LABEL[m.risk.flag]}
                  </Badge>
                  <span className="text-faint">{Math.round(m.risk.confidence * 100)}% confidence</span>
                </p>
              )}
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2 border-t border-white/7 px-4 py-3 text-[13px] text-faint">
          <ShieldCheck aria-hidden className="size-4 text-brand-text" />
          Tagged on arrival. Nothing waits for a human to label it.
        </div>
      </Window>
    </div>
  )
}

/** The fused figure: mean, interval and the per-channel split. */
export function FusionMock() {
  const f = fuse(bank.map((m) => ({ channel: m.channel, score: m.tags.score })))
  return (
    <Window title="Fused signal · Kembara Bank" right={<Badge tone="amber">Wide interval</Badge>}>
      <div className="grid gap-5 p-5 text-left sm:grid-cols-[190px_1fr] sm:p-6">
        <div>
          <p className="text-[13px] text-muted">Net sentiment</p>
          <p className="mt-1 text-[52px] leading-none font-normal tracking-[-0.03em] tabular-nums" style={{ color: sentimentColour(f.mean) }}>
            {pct(f.mean)}
          </p>
          <p className="mt-1 text-[13px] text-muted tabular-nums">
            95% CI {pct(f.low)} to {pct(f.high)}
          </p>
          <FusionScale className="mt-4" mean={f.mean} low={f.low} high={f.high} />
          <p className="mt-4 text-[12px] text-faint">
            Beta({f.alpha.toFixed(1)}, {f.beta.toFixed(1)}) over {f.n} items
          </p>
        </div>
        <div className="grid content-start gap-4">
          {f.byChannel.map((c) => (
            <ChannelRow key={c.channel} label={CHANNEL_LABEL[c.channel]} mean={c.mean} n={c.n} />
          ))}
          <div className="rounded-[12px] bg-brand/8 p-3 text-[13px] leading-snug text-muted ring-1 ring-inset ring-brand/15">
            <p className="mb-2 flex items-center gap-1.5 text-fg">
              <Check aria-hidden className="size-3.5 text-brand-text" />
              Public news and client WhatsApp agree
            </p>
            The news says we warned customers. WhatsApp says the warning has not reached them. Both are true, so the interval stays wide.
          </div>
        </div>
      </div>
    </Window>
  )
}

/** A draft waiting for named approvers. */
export function DraftMock() {
  return (
    <Window title="Draft · Kembara Bank · holding" right={<Badge tone="amber" dot>Pending approval</Badge>}>
      <div className="grid gap-4 p-5 text-left sm:p-6">
        <div className="rounded-[14px] bg-surface-2 p-4 ring-1 ring-inset ring-line">
          <p className="text-[13px] text-faint">Variant 1 of 2 · English</p>
          <p className="mt-2 text-[15px] leading-relaxed text-fg">
            We have seen the forwarded “refund link” message. It is not from Kembara Bank. We will never ask for a card number or a one-time password through a link.
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-fg">
            If you shared details, call the number on the back of your card now. We will share a full update by 5pm today.
          </p>
        </div>
        <p className="text-[13.5px] text-muted">Awaiting Farah Idris and Daniel Chin. Brief checked against 3 matching mentions.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Meter label="Brand voice match" value={92} />
          <Meter label="Reading level" value={78} detail="Plain" />
        </div>
      </div>
    </Window>
  )
}
