import { useLayoutEffect, useState } from 'react'
import { READING_MAX_WIDTH } from '../theme/theme'

/** Width of the "On this page" rail when it is shown beside the text. */
export const TOC_WIDTH = 232
/** Gap between the reading column and the rail. */
export const TOC_GAP = 40
/** The narrowest reading column we accept before moving the contents into a drawer. */
const READING_MIN_WIDTH = 720

/**
 * Decides whether a page's table of contents sits in a sticky rail or behind a "Contents" button.
 *
 * The answer depends on the room the page actually has, not on the viewport: with the two-level
 * sections sidebar open, a 1500 px screen leaves ~900 px for the page, and a 280 px rail there
 * would squeeze the text to ~580 px. So the grid is measured, and the rail appears only when the
 * reading column keeps at least `READING_MIN_WIDTH`.
 */
export function useTocRail() {
  const [el, setEl] = useState<HTMLElement | null>(null)
  const [rail, setRail] = useState(false)

  useLayoutEffect(() => {
    if (!el) return
    const fits = (width: number) => width >= READING_MIN_WIDTH + TOC_GAP + TOC_WIDTH
    const observer = new ResizeObserver(([entry]) => setRail(fits(entry.contentRect.width)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [el])

  return {
    measure: setEl,
    rail,
    columns: rail ? `minmax(0, ${READING_MAX_WIDTH}px) ${TOC_WIDTH}px` : 'minmax(0, 1fr)',
    gap: rail ? `${TOC_GAP}px` : 0,
  }
}
