import { Container } from '../components/Container'
import { Reveal } from '../components/Reveal'
import { whatItDoes } from '../content'

export function WhatItDoes() {
  return (
    <section id="what-it-does" className="scroll-mt-24 bg-band py-20 sm:py-28">
      <Container>
        <Reveal>
          <h2 className="text-[32px] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">{whatItDoes.title}</h2>
          <p className="prose-measure mt-5 text-[16px] leading-[1.65] text-muted sm:text-[17px]">
            {whatItDoes.description}
          </p>
        </Reveal>

        <dl className="mt-12 border-b border-line-strong/60">
          {whatItDoes.items.map((item, i) => (
            <Reveal key={item.term} delay={Math.min(i, 3) * 0.04}>
              <div className="grid gap-2 border-t border-line-strong/60 py-6 md:grid-cols-[200px_1fr] md:gap-10 md:py-7 lg:grid-cols-[260px_1fr] lg:gap-12">
                <dt className="text-[15px] font-semibold leading-relaxed text-fg">{item.term}</dt>
                <dd className="prose-measure text-[15px] leading-[1.7] text-fg/75">{item.body}</dd>
              </div>
            </Reveal>
          ))}
        </dl>
      </Container>
    </section>
  )
}
