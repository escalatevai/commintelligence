import * as React from 'react'

import { cn } from '../../lib/utils'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'w-full rounded-control border border-line-strong bg-surface-2 px-3 py-2 text-[14px] leading-relaxed text-fg outline-none transition-colors placeholder:text-faint focus:border-brand focus:ring-2 focus:ring-brand/25 disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
