import { motion } from 'motion/react'
import { useState } from 'react'

import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { DashboardMock } from '../components/DashboardMock'
import { hero } from '../content'
import { cx } from '../lib/cx'

const ease = [0.22, 1, 0.36, 1] as const

// The script word must stay inside its line, so the active line is split on it.
function HeadlineLine({ line }: { line: string }) {
  if (!line.includes(hero.scriptWord)) {
    return <>{line}</>
  }
  const [before, after] = line.split(hero.scriptWord)
  return (
    <>
      {before}
      <span className="script inline-block text-[1.08em] leading-[0.7]">{hero.scriptWord}</span>
      {after}
    </>
  )
}

export function Hero() {
  const [lang, setLang] = useState(hero.languages[0].code)
  const active = hero.languages.find((l) => l.code === lang) ?? hero.languages[0]

  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] bg-[radial-gradient(60%_60%_at_50%_0%,#e8f0fe_0%,rgba(248,249,250,0)_100%)]"
      />
      <Container className="relative">
        <div className="mx-auto flex max-w-4xl flex-col items-center pt-16 pb-10 text-center sm:pt-20">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease }}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-1.5 text-[12.5px] font-medium text-muted shadow-[0_1px_2px_rgb(60_64_67/0.08)]"
          >
            <span className="round size-2 bg-[#34a853]" />
            {hero.badge}
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.05, ease }}
            className="mt-7 text-balance text-[40px] font-bold leading-[1.06] tracking-[-0.04em] sm:text-[62px] sm:leading-[1.03] lg:text-[72px]"
          >
            {active.lines.map((line, i) => (
              <span key={`${active.code}-${i}`} className="block">
                <HeadlineLine line={line} />
              </span>
            ))}
          </motion.h1>

          <div
            role="group"
            aria-label="Show the headline in another language"
            className="mt-7 inline-flex items-center gap-1 rounded-full border border-line bg-surface p-1 text-[13px] font-medium shadow-[0_1px_2px_rgb(60_64_67/0.06)]"
          >
            {hero.languages.map((language) => (
              <button
                key={language.code}
                type="button"
                aria-pressed={language.code === lang}
                onClick={() => setLang(language.code)}
                className={cx(
                  'rounded-full px-3.5 py-1.5 transition-colors',
                  language.code === lang
                    ? 'bg-surface-3 text-accent-2'
                    : 'text-muted hover:bg-surface-2 hover:text-fg',
                )}
              >
                {language.code}
              </button>
            ))}
          </div>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease }}
            className="mt-6 max-w-[46em] text-pretty text-[16px] leading-[1.65] text-muted sm:text-[18px]"
          >
            {hero.description}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease }}
            className="mt-8 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row"
          >
            <Button size="lg" href={hero.primary.href} className="w-full sm:w-auto sm:min-w-[200px]">
              {hero.primary.label}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              href={hero.secondary.href}
              className="w-full sm:w-auto sm:min-w-[200px]"
            >
              {hero.secondary.label}
            </Button>
          </motion.div>

          <p className="mt-5 max-w-2xl text-[12.5px] leading-relaxed text-faint">{hero.footnote}</p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.3, ease }}
          className="relative pb-20 sm:pb-24"
        >
          <DashboardMock />
        </motion.div>
      </Container>
    </section>
  )
}
