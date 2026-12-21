import {
  ClipboardList,
  FileText,
  Image,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  Upload,
  Video,
  type LucideIcon,
} from 'lucide-react'

import { Container } from '../components/Container'
import { Reveal } from '../components/Reveal'
import { whatItDoes } from '../content'

const icons: Record<string, LucideIcon> = {
  image: Image,
  text: FileText,
  video: Video,
  face: ScanFace,
  batch: Upload,
  cases: ClipboardList,
  rechecks: RefreshCw,
  shield: ShieldCheck,
}

const levelTone: Record<string, { pill: string; dot: string }> = {
  good: { pill: 'bg-good-bg text-good', dot: 'bg-good' },
  watch: { pill: 'bg-watch-bg text-watch', dot: 'bg-warn-dot' },
  note: { pill: 'bg-surface-3 text-accent-2', dot: 'bg-accent' },
}

export function WhatItDoes() {
  return (
    <section id="what-it-does" className="scroll-mt-24 py-20 sm:py-24">
      <Container>
        <Reveal>
          <div className="max-w-2xl">
            <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-accent">
              {whatItDoes.kicker}
            </p>
            <h2 className="mt-3 text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">
              {whatItDoes.title}
            </h2>
            <p className="mt-4 text-[16px] leading-[1.65] text-muted sm:text-[17px]">
              {whatItDoes.description}
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {whatItDoes.items.map((item, i) => {
            const Icon = icons[item.icon] ?? ShieldCheck
            return (
              <Reveal key={item.term} delay={Math.min(i, 3) * 0.04}>
                <article className="h-full rounded-card border border-line bg-surface p-5 shadow-[0_1px_2px_rgb(60_64_67/0.06)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-12px_rgb(60_64_67/0.25)]">
                  <span className="grid size-10 place-items-center rounded-card-sm bg-surface-3 text-accent">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-[16px] font-semibold leading-snug tracking-[-0.01em]">{item.term}</h3>
                  <p className="mt-1.5 text-[13.5px] leading-[1.6] text-muted">{item.body}</p>
                </article>
              </Reveal>
            )
          })}
        </div>

        {/* Method and evidence levels */}
        <div id="evidence" className="scroll-mt-24 pt-20 sm:pt-24">
          <Reveal>
            <div className="max-w-2xl">
              <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-accent">The method</p>
              <h2 className="mt-3 text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">
                {whatItDoes.evidenceTitle}
              </h2>
              <p className="mt-4 text-[16px] leading-[1.65] text-muted sm:text-[17px]">
                {whatItDoes.evidenceDescription}
              </p>
            </div>
          </Reveal>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {whatItDoes.levels.map((item, i) => {
              const tone = levelTone[item.tone] ?? levelTone.note
              return (
                <Reveal key={item.level} delay={i * 0.05}>
                  <div className="h-full rounded-card border border-line bg-surface p-5 shadow-[0_1px_2px_rgb(60_64_67/0.06)]">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12px] font-medium ${tone.pill}`}
                    >
                      <span className={`round size-1.5 ${tone.dot}`} />
                      {item.level}
                    </span>
                    <p className="mt-3 text-[14px] leading-[1.65] text-muted">{item.body}</p>
                  </div>
                </Reveal>
              )
            })}
          </div>

          <Reveal delay={0.05}>
            <div className="mt-4 rounded-card border border-line bg-surface p-6 shadow-[0_1px_2px_rgb(60_64_67/0.06)] sm:p-8">
              <h3 className="text-[18px] font-semibold tracking-[-0.01em]">{whatItDoes.stepsTitle}</h3>
              <ol className="mt-5 grid gap-6 md:grid-cols-3">
                {whatItDoes.steps.map((step, i) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-3 text-[12px] font-semibold text-accent-2">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-[14.5px] font-semibold leading-snug">{step.title}</p>
                      <p className="mt-1 text-[13.5px] leading-[1.6] text-muted">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-6 flex items-center gap-2 border-t border-line pt-5 text-[12.5px] text-faint">
                <ShieldCheck className="size-3.5 shrink-0" />
                {whatItDoes.methodNote}
              </p>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  )
}
