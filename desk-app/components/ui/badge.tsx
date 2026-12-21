import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../../lib/utils'

const badgeVariants = cva('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium whitespace-nowrap', {
  variants: {
    variant: {
      default: 'border-transparent bg-[#f1f3f4] text-[#5f6368]',
      positive: 'border-transparent bg-[#e6f4ea] text-[#137333]',
      negative: 'border-transparent bg-[#fce8e6] text-[#c5221f]',
      warning: 'border-transparent bg-[#fef7e0] text-[#b06000]',
      muted: 'border-transparent bg-[#f1f3f4] text-[#80868b]',
      outline: 'border-line-strong bg-transparent text-fg',
    },
  },
  defaultVariants: { variant: 'default' },
})

function Badge({ className, variant, ...props }: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
