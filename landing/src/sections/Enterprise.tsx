import { ArrowRight, FileCheck2, KeyRound, Plug, ShieldCheck, type LucideIcon } from 'lucide-react'

import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { Reveal } from '../components/Reveal'
import { enterprise } from '../content'

const icons: Record<string, LucideIcon> = {
  isolation: ShieldCheck,
  access: KeyRound,
  evidence: FileCheck2,
  integrations: Plug,
}

export function Enterprise() {
  return (
    <section id="enterprise" className="scroll-mt-24 py-20 sm:py-24">
      <Container>
        <Reveal>
          <div className="max-w-2xl">
            <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-accent">
              {enterprise.kicker}
            </p>
            <h2 className="mt-3 text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">
              {enterprise.title}
            </h2>
            <p className="mt-4 text-[16px] leading-[1.65] text-muted sm:text-[17px]">
              {enterprise.description}
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {enterprise.cards.map((card, i) => {
            const Icon = icons[card.icon] ?? ShieldCheck
            return (
              <Reveal key={card.term} delay={Math.min(i, 3) * 0.04}>
                <article className="h-full rounded-card border border-line bg-surface p-5 shadow-[0_1px_2px_rgb(60_64_67/0.06)]">
                  <span className="grid size-10 place-items-center rounded-card-sm bg-surface-3 text-accent">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 text-[15.5px] font-semibold leading-snug tracking-[-0.01em]">
                    {card.term}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-[1.6] text-muted">{card.body}</p>
                </article>
              </Reveal>
            )
          })}
        </div>

        <Reveal delay={0.05}>
          <div className="mt-4 grid gap-6 rounded-card border border-line bg-surface p-6 shadow-[0_1px_2px_rgb(60_64_67/0.06)] sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {enterprise.facts.map((fact) => (
                  <div key={fact.label}>
                    <dt className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-faint">
                      {fact.label}
                    </dt>
                    <dd className="mt-1 text-[14px] font-medium leading-snug text-fg">{fact.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-6 border-t border-line pt-5">
                <p className="text-[14.5px] font-semibold">{enterprise.asideTitle}</p>
                <p className="mt-1 max-w-2xl text-[13.5px] leading-[1.6] text-muted">
                  {enterprise.asideBody}
                </p>
              </div>
            </div>
            <Button href={enterprise.cta.href} className="w-full justify-center lg:w-auto">
              {enterprise.cta.label}
              <ArrowRight aria-hidden />
            </Button>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}
