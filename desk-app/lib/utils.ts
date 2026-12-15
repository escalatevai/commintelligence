import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Joins class names and lets a later class win over an earlier one, as shadcn/ui expects. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
