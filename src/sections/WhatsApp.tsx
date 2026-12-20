import { Check, MessageCircle } from 'lucide-react'

import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { Photo } from '../components/Photo'
import { Eyebrow } from '../components/SectionHeading'
import { IMAGES, WHATSAPP } from '../content'

/** The client WhatsApp block: the one channel public monitoring tools cannot see. */
export function WhatsApp() {
  return (
    <section className="py-24 sm:py-32">
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="relative">
            <Photo image={IMAGES.community} className="aspect-[3/2] w-full rounded-card object-cover" />
            <div className="depth absolute right-4 -bottom-8 w-[268px] rounded-card-sm bg-surface/90 p-4 shadow-float backdrop-blur-xl sm:-right-6">
              <p className="flex items-center gap-2 text-[13.5px] font-medium">
                <MessageCircle aria-hidden className="size-4 text-brand-text" /> Pairing
              </p>
              <p className="mt-2 text-[13px] text-muted">Send this code from the client’s WhatsApp Business line.</p>
              <p className="mt-2 text-center font-mono text-[26px] tracking-[0.3em] text-fg">604 218</p>
              <ul className="mt-3 grid gap-1.5 text-[12.5px] text-muted">
                <li className="flex items-center gap-1.5">
                  <Check aria-hidden className="size-3.5 text-brand-text" /> Receive-only
                </li>
                <li className="flex items-center gap-1.5">
                  <Check aria-hidden className="size-3.5 text-brand-text" /> 14-day retention
                </li>
                <li className="flex items-center gap-1.5">
                  <Check aria-hidden className="size-3.5 text-brand-text" /> Numbers dropped on arrival
                </li>
              </ul>
            </div>
          </div>
          <div>
            <Eyebrow>{WHATSAPP.eyebrow}</Eyebrow>
            <h2 className="mt-3 text-[34px] leading-[1.08] font-normal tracking-[-0.025em] text-stage sm:text-[48px]">{WHATSAPP.title}</h2>
            <p className="mt-4 max-w-[520px] text-[17px] leading-relaxed text-muted">{WHATSAPP.body}</p>
            <ul className="mt-6 grid gap-2.5">
              {WHATSAPP.points.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-[15.5px] text-fg">
                  <Check aria-hidden className="mt-1 size-4 shrink-0 text-brand-text" /> {p}
                </li>
              ))}
            </ul>
            <ButtonLink href={WHATSAPP.cta.href} variant="secondary" className="mt-8">
              {WHATSAPP.cta.label}
            </ButtonLink>
          </div>
        </div>
      </Container>
    </section>
  )
}
