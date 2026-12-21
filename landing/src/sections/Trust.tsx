import { Check } from 'lucide-react'

import { Container } from '../components/Container'
import { Reveal } from '../components/Reveal'
import { trust } from '../content'

export function Trust() {
  return (
    <section id="trust" className="scroll-mt-24 border-y border-line bg-surface py-20 sm:py-24">
      <Container>
        <Reveal>
          <div className="max-w-2xl">
            <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-accent">{trust.kicker}</p>
            <h2 className="mt-3 text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">
              {trust.title}
            </h2>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {trust.items.map((item, i) => (
            <Reveal key={item.term} delay={Math.min(i, 3) * 0.04}>
              <div className="h-full rounded-card border border-line bg-bg p-5">
                <h3 className="text-[14.5px] font-semibold leading-snug">{item.term}</h3>
                <p className="mt-2 text-[13.5px] leading-[1.65] text-muted">{item.body}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.05}>
          <div className="mt-10 rounded-card border border-line bg-surface p-6 shadow-[0_1px_2px_rgb(60_64_67/0.06)] sm:p-8">
            <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-accent">{trust.coverageKicker}</p>
            <h3 className="mt-2 text-[20px] font-semibold tracking-[-0.015em]">{trust.coverageTitle}</h3>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {trust.coverage.covered.map((line) => (
                <li key={line} className="flex items-start gap-2.5 text-[14px] leading-snug text-fg/90">
                  <span className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-good-bg text-good">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  {line}
                </li>
              ))}
            </ul>
            <ul className="mt-6 flex flex-col gap-1.5 border-t border-line pt-4 text-[12.5px] leading-relaxed text-faint">
              {trust.coverage.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}
