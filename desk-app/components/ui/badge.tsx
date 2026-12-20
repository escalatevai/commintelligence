import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../../lib/utils'

const badgeVariants = cva('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11.5px] whitespace-nowrap', {
  variants: {
    variant: {
      default: 'border-line bg-surface-2 text-muted',
      positive: 'border-brand/30 bg-brand/10 text-brand-text',
      negative: 'border-danger/30 bg-danger/10 text-danger',
      warning: 'border-amber/30 bg-amber/10 text-amber',
      muted: 'border-line bg-bg/40 text-faint',
      outline: 'border-line-strong bg-transparent text-fg',
    },
  },
  defaultVariants: { variant: 'default' },
})

function Badge({ className, variant, ...props }: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
