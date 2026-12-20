import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * shadcn/ui helper: joins class strings and lets a later Tailwind class win
 * over an earlier one with the same property.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
