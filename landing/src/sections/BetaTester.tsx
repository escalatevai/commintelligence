import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Container } from '../components/Container'
import { EarlyAccessForm } from '../components/EarlyAccessForm'
import { Reveal } from '../components/Reveal'
import { beta, betaForm } from '../content'

export function BetaTester() {
  const [withInvite, setWithInvite] = useState(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('invite'),
  )

  useEffect(() => {
    const sync = () => setWithInvite(new URLSearchParams(window.location.search).has('invite'))
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  const openInvite = () => {
    setWithInvite(true)
    const url = new URL(window.location.href)
    url.searchParams.set('invite', '1')
    url.hash = 'beta'
    window.history.replaceState(null, '', url.toString())
    requestAnimationFrame(() => {
      document.getElementById('ea-invite')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }

  return (
    <section id="beta" className="scroll-mt-24 py-20 sm:py-24">
      <Container>
        <Reveal>
          <div className="depth relative overflow-hidden rounded-card bg-surface shadow-glow">
            <div className="grid lg:grid-cols-[1.2fr_1fr]">
              <div className="p-7 sm:p-10">
                <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-accent">{beta.kicker}</p>
                <h2 className="mt-3 max-w-lg text-balance text-[28px] font-bold leading-[1.12] tracking-[-0.03em] sm:text-[36px]">
                  {beta.title}
                </h2>
                <p className="mt-4 text-[15.5px] leading-[1.65] text-muted">{beta.intro}</p>

                <ul className="mt-6 flex flex-col gap-3.5">
                  {beta.points.map((point) => (
                    <li key={point.label} className="flex items-start gap-3 text-[14.5px] leading-[1.65] text-muted">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-surface-3 text-accent">
                        <Check className="size-3" strokeWidth={3} />
                      </span>
                      <span>
                        <span className="font-medium text-fg">{point.label}</span> {point.body}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col justify-center border-t border-line bg-bg p-7 sm:p-10 lg:border-l lg:border-t-0">
                <h3 className="text-[18px] font-semibold tracking-[-0.01em]">{betaForm.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{betaForm.intro}</p>

                <div className="mt-5">
                  <EarlyAccessForm withInvite={withInvite} />
                </div>

                <p className="mt-5 text-[13.5px] leading-relaxed text-muted">
                  {beta.contact.lead}{' '}
                  <a
                    href={`mailto:${beta.contact.email}`}
                    className="font-medium text-accent underline underline-offset-4 hover:text-accent-2"
                  >
                    {beta.contact.email}
                  </a>{' '}
                  or{' '}
                  <a
                    href={`tel:${beta.contact.phone.replace(/[^+\d]/g, '')}`}
                    className="whitespace-nowrap font-medium text-accent underline underline-offset-4 hover:text-accent-2"
                  >
                    {beta.contact.phone}
                  </a>
                </p>

                <p className="mt-4 border-t border-line pt-4 text-[13.5px] text-muted">
                  {beta.invite.prompt}{' '}
                  <button
                    type="button"
                    onClick={openInvite}
                    className="font-medium text-accent underline underline-offset-4 hover:text-accent-2"
                  >
                    {beta.invite.label}
                  </button>
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}
