import type { SlopSeverity } from '@/lib/pack-types'

/** Severity label in words: colour never carries the meaning on its own. */
export const SEVERITY_LABEL: Record<SlopSeverity, string> = {
  high: 'Alta',
  medium: 'Media',
  low: 'Baja',
}

export const SEVERITY_CLASS: Record<SlopSeverity, string> = {
  high: 'text-danger border-danger/50 bg-danger/10',
  medium: 'text-warning border-warning/50 bg-warning/10',
  low: 'text-muted border-border bg-text/8',
}

/** The outline of a region box on an image: the severity colour, never a fill. */
export const SEVERITY_BORDER: Record<SlopSeverity, string> = {
  high: 'border-danger',
  medium: 'border-warning',
  low: 'border-muted',
}
