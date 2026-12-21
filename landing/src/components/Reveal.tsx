import { motion } from 'motion/react'
import type { ReactNode } from 'react'

// Fade-and-rise on mount. Wrap a block; stagger siblings with `delay`.
export function Reveal({
  children,
  delay = 0,
  className,
  y = 14,
}: {
  children: ReactNode
  delay?: number
  className?: string
  y?: number
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}
