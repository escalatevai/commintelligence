import { AnimatePresence, motion } from 'motion/react'
import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '../components/Button'
import { Logo } from '../components/Logo'
import { nav } from '../content'

export function Nav() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // Highlight the link for the section in view, so the top bar shows where you are.
  useEffect(() => {
    const ids = nav.links.map((link) => link.href.replace('#', ''))
    const sync = () => {
      let current = ''
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= 140) current = `#${id}`
      }
      setActive(current)
    }
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    window.addEventListener('resize', sync)
    return () => {
      window.removeEventListener('scroll', sync)
      window.removeEventListener('resize', sync)
    }
  }, [])

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface/90 backdrop-blur">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-[14px] focus:font-medium focus:text-on-accent"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-[72px] w-full max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-5 lg:flex xl:gap-7">
          {nav.links.map((link) => {
            const on = active === link.href
            return (
              <a
                key={link.label}
                href={link.href}
                aria-current={on ? 'location' : undefined}
                className={`relative text-[14px] font-medium transition-colors ${on ? 'text-fg' : 'text-muted hover:text-fg'}`}
              >
                {link.label}
                {on && (
                  <span
                    aria-hidden
                    className="absolute -bottom-1.5 left-0 h-0.5 w-full rounded-full bg-accent"
                  />
                )}
              </a>
            )
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 md:flex">
            {/* Below lg the sign-in link moves into the menu, so the bar keeps its space. */}
            <a
              href={nav.signIn.href}
              className="hidden rounded-full px-4 py-2 text-[14px] font-medium text-accent transition-colors hover:bg-surface-2 lg:inline"
            >
              {nav.signIn.label}
            </a>
            <Button href={nav.cta.href}>{nav.cta.label}</Button>
          </div>

          <button
            type="button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
            className="grid size-10 place-items-center rounded-full text-fg transition-colors hover:bg-surface-2 lg:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            key="sheet"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-line bg-surface lg:hidden"
          >
            <nav aria-label="Mobile" className="mx-auto w-full max-w-[1280px] px-5 py-4 sm:px-8">
              <ul className="flex flex-col">
                {nav.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      onClick={() => setOpen(false)}
                      aria-current={active === link.href ? 'location' : undefined}
                      className={`flex h-12 items-center border-b border-line/60 text-[15px] font-medium transition-colors last:border-b-0 ${active === link.href ? 'text-accent' : 'text-fg hover:text-accent'}`}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-col gap-2 border-t border-line pt-4">
                {/* From md the bar already shows this button, so the menu drops it. */}
                <Button href={nav.cta.href} onClick={() => setOpen(false)} className="w-full md:hidden">
                  {nav.cta.label}
                </Button>
                <Button
                  variant="secondary"
                  href={nav.signIn.href}
                  onClick={() => setOpen(false)}
                  className="w-full"
                >
                  {nav.signIn.label}
                </Button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
