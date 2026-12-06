import { useState } from 'react'

/** Shows a list a page at a time, so a report with hundreds of findings never turns into an endless page. */
export function usePaged<T>(items: T[], step: number) {
  const [shown, setShown] = useState(step)
  const visible = items.slice(0, shown)
  const remaining = Math.max(0, items.length - visible.length)
  return {
    visible,
    remaining,
    more: () => setShown((count) => count + step),
    all: () => setShown(items.length),
  }
}
