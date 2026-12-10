import type { PropertyType } from '@/types/flexform'

// ─── Type dot colors for scannable type badges ───────────────────────────────
export const TYPE_DOT_CLASS: Record<PropertyType, string> = {
  string: 'inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 bg-[oklch(0.78_0.14_155)]',
  number: 'inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 bg-[oklch(0.72_0.18_50)]',
  boolean: 'inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 bg-[oklch(0.7_0.19_280)]',
  array: 'inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 bg-[oklch(0.75_0.16_175)]',
  object: 'inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 bg-[oklch(0.68_0.16_220)]',
  null: 'inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 bg-muted-foreground',
}

export const TYPE_TEXT_CLASS: Partial<Record<PropertyType, string>> = {
  string: 'text-code-string',
  number: 'text-code-number',
  boolean: 'text-code-boolean',
}
