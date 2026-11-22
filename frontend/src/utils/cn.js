import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Utility helper to conditionally merge Tailwind CSS classes
 * without style precedence conflicts.
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
