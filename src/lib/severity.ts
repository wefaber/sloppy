import type { SlopSeverity } from '@/lib/pack-types'

/** Severity label in words: colour never carries the meaning on its own. */
export const SEVERITY_LABEL: Record<SlopSeverity, string> = {
  high: 'Alta',
  medium: 'Media',
  low: 'Baja',
}

export const SEVERITY_CLASS: Record<SlopSeverity, string> = {
  high: 'border-transparent bg-danger text-bg',
  medium: 'border-transparent bg-warning text-bg',
  low: 'border-transparent bg-muted text-bg',
}

/** The outline of a region box on an image: the severity colour, never a fill. */
export const SEVERITY_BORDER: Record<SlopSeverity, string> = {
  high: 'border-danger',
  medium: 'border-warning',
  low: 'border-muted',
}
