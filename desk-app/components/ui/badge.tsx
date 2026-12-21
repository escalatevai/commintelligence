import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../../lib/utils'

const badgeVariants = cva('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium whitespace-nowrap', {
  variants: {
    variant: {
      default: 'border-transparent bg-surface-2 text-muted',
      positive: 'border-transparent bg-good-soft text-good',
      negative: 'border-transparent bg-danger-soft text-danger',
      warning: 'border-transparent bg-warn-soft text-warn',
      muted: 'border-transparent bg-surface-2 text-faint',
      outline: 'border-line-strong bg-transparent text-fg',
    },
  },
  defaultVariants: { variant: 'default' },
})

function Badge({ className, variant, ...props }: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
