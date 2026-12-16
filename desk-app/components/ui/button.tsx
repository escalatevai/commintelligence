import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../../lib/utils'

/* shadcn/ui Button, styled with the PRVAIL desk tokens (mint fill, squircle
   control radius, AA text on dark). */
const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-control font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand/40 disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-brand text-on-brand hover:bg-[#3ae69a]',
        outline: 'border border-line-strong bg-surface-2 text-fg hover:border-brand/50',
        secondary: 'border border-line bg-surface text-fg hover:bg-white/5',
        ghost: 'text-muted hover:bg-white/6 hover:text-fg',
        danger: 'border border-danger/30 bg-danger/10 text-danger hover:bg-danger/20',
        link: 'text-brand-text underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-11 px-3.5 text-[14px] sm:h-9 sm:px-3 sm:text-[13.5px]',
        sm: 'h-11 px-3 text-[13.5px] sm:h-8 sm:px-2.5 sm:text-[12.5px]',
        lg: 'h-11 px-4 text-[14px] sm:h-10',
        icon: 'size-11 sm:size-9',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button'
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />
}

export { Button, buttonVariants }
