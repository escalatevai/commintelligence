import * as React from 'react'

import { cn } from '../../lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-10 w-full rounded-control border border-line-strong bg-surface px-3 text-[14px] text-fg outline-none transition-colors placeholder:text-faint hover:border-[#9aa0a6] focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
