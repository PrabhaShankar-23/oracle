import Box from '@mui/material/Box'
import type { ReactNode } from 'react'
import { FONT_MONO } from '../../theme/theme'
import { tableStyles } from './tableStyles'

type Props = {
  columns: ReactNode[]
  rows: ReactNode[][]
  /** Shown under the table. */
  caption?: ReactNode
  /** Accessible name for the scroll region (defaults to a string caption). */
  label?: string
  /** Column indexes set in the monospace font (identifiers, complexities). */
  mono?: number[]
  /** Below this width the table scrolls sideways instead of squeezing its cells. */
  minWidth?: number
  /** Style the first column as the row's label. Default on when there are 2+ columns. */
  rowLabels?: boolean
}

/**
 * The site's table for React-built content: same header band, zebra rows and hover as tables
 * in vault HTML (both come from `tableStyles`), with proper `scope` on header cells.
 */
export default function DataTable({ columns, rows, caption, label, mono = [], minWidth, rowLabels = columns.length > 1 }: Props) {
  const monoSet = new Set(mono)
  return (
    <Box tabIndex={0} role="region" aria-label={label ?? (typeof caption === 'string' ? caption : 'Table')} sx={(t) => ({ ...tableStyles(t).wrapper, my: 0 })}>
      <Box component="table" sx={(t) => ({ ...tableStyles(t).table, minWidth: minWidth ?? (columns.length > 2 ? 520 : 320) })}>
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c, i) => (
              <Box key={i} component="th" scope="col" sx={(t) => ({ ...tableStyles(t).cell, ...tableStyles(t).th })}>
                {c}
              </Box>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <Box
              component="tr"
              key={r}
              sx={(t) => ({
                ...(r % 2 === 1 ? tableStyles(t).zebra : {}),
                '&:hover': tableStyles(t).hover,
                '&:last-of-type td': { borderBottom: 0 },
              })}
            >
              {row.map((cell, i) => (
                <Box
                  key={i}
                  component="td"
                  sx={(t) => ({
                    ...tableStyles(t).cell,
                    ...tableStyles(t).td,
                    ...(rowLabels && i === 0 ? tableStyles(t).firstCol : {}),
                    ...(monoSet.has(i) ? { fontFamily: FONT_MONO, fontSize: '0.8125rem' } : {}),
                  })}
                >
                  {cell}
                </Box>
              ))}
            </Box>
          ))}
        </tbody>
      </Box>
    </Box>
  )
}
