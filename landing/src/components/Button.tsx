import type { ComponentPropsWithoutRef, ReactNode } from 'react'

import { cx } from '../lib/cx'

type Variant = 'primary' | 'secondary' | 'quiet'
type Size = 'md' | 'lg'

const base =
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background-color,color,border-color,transform,box-shadow] duration-200 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0'

const variants: Record<Variant, string> = {
  primary:
    'bg-accent text-on-accent shadow-[0_1px_2px_rgb(60_64_67/0.3)] hover:bg-accent-2 hover:shadow-[0_2px_6px_rgb(26_115_232/0.35)]',
  secondary: 'border border-line bg-surface text-fg hover:bg-surface-2',
  quiet: 'text-accent hover:bg-surface-2',
}

// Heights match the inputs they sit beside: md = 40px, lg = 48px.
const sizes: Record<Size, string> = {
  md: 'h-10 rounded-control px-5 text-[14px]',
  lg: 'h-12 rounded-control-lg px-7 text-[15px]',
}

type Common = { variant?: Variant; size?: Size; className?: string; children: ReactNode }
type ButtonProps =
  | (Common & { href: string } & ComponentPropsWithoutRef<'a'>)
  | (Common & { href?: undefined } & ComponentPropsWithoutRef<'button'>)

export function Button(props: ButtonProps) {
  const { variant = 'primary', size = 'md', className, children, ...rest } = props
  const classes = cx(base, variants[variant], sizes[size], className)
  if ('href' in rest && rest.href !== undefined) {
    return (
      <a className={classes} {...(rest as ComponentPropsWithoutRef<'a'>)}>
        {children}
      </a>
    )
  }
  return (
    <button type="button" className={classes} {...(rest as ComponentPropsWithoutRef<'button'>)}>
      {children}
    </button>
  )
}
