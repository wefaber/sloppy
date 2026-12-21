import type { IconComponent } from 'runeicons-react'
import { ICON } from '@/lib/styles'

/** RuneIcons paint in currentColor and take no aria props: wrap them so they stay decorative next to a label. */
export function Glyph({
  icon: Icon,
  size = ICON,
}: {
  icon: IconComponent
  size?: number
}) {
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center"
      data-part="icon"
    >
      <Icon size={size} />
    </span>
  )
}
