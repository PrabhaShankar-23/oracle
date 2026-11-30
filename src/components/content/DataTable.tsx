import Box from '@mui/material/Box'
import type { SxProps, Theme } from '@mui/material/styles'
import type { ReactNode } from 'react'
import { FONT_MONO, HEADER_HEIGHT } from '../../theme/theme'
import { classifyColumn, type ColumnFit } from './columnFit'
import { tableStyles } from './tableStyles'

/**
 * One column, in the spirit of MUI X's `GridColDef`: what the header says, how the column takes
 * its width, and how its cells look. A bare string (or node) is shorthand for `{ header }`.
 */
export type ColumnDef = {
  header: ReactNode
  /**
   * How the column sizes. `content`: one line, as wide as its longest value. `label`: a row label
   * that wraps at words but keeps a readable width. `fill`: takes the remaining space.
   * `auto` (default): picks one of these from the column's text, as vault tables do.
   */
  fit?: ColumnFit | 'auto'
  /** Fixed width, or limits on the fitted one (any CSS length; numbers are px). */
  width?: number | string
  minWidth?: number | string
  maxWidth?: number | string
  /** Default: right for an all-numeric column under `auto`, else left. */
  align?: 'left' | 'center' | 'right'
  /** `label`: the row's name (weight 500). `muted`: secondary text. `code`: monospace. */
  variant?: 'default' | 'label' | 'muted' | 'code'
  /** Per-column style overrides, applied to the header and every cell of the column. */
  sx?: SxProps<Theme>
  /** Override for the header cell only. */
  headerSx?: SxProps<Theme>
}

type Props = {
  columns: (ReactNode | ColumnDef)[]
  rows: ReactNode[][]
  /**
   * Plain text of each cell, for `auto` fits when `rows` holds elements rather than strings.
   * Without it, a column whose cells aren't text is treated as prose (`fill`; `label` if first).
   */
  cellText?: string[][]
  /** Shown under the table. */
  caption?: ReactNode
  /** Accessible name for the scroll region (defaults to a string caption). */
  label?: string
  /** Column indexes set in monospace: shorthand for `variant: 'code'` on those columns. */
  mono?: number[]
  /** Below this width the table scrolls sideways instead of squeezing its cells. */
  minWidth?: number
  /** `small` tightens the cell padding, for dense reference tables. */
  size?: 'small' | 'medium'
  /** Alternate row shading. Default on. */
  striped?: boolean
  /** Row highlight under the pointer. Default on. */
  hover?: boolean
  /** Keep the header row in view while the page scrolls past a long table. */
  stickyHeader?: boolean
  /** Style the first column as the row's label when it sets no variant. Default on with 2+ columns. */
  rowLabels?: boolean
  sx?: SxProps<Theme>
}

const isDef = (c: ReactNode | ColumnDef): c is ColumnDef =>
  typeof c === 'object' && c !== null && !Array.isArray(c) && 'header' in c

const toText = (n: ReactNode): string => (typeof n === 'string' || typeof n === 'number' ? String(n) : '')

const asArray = (x?: SxProps<Theme>) => (x === undefined ? [] : Array.isArray(x) ? x : [x])

/**
 * The site's table for React-built content. Same colours, header band, zebra rows and hover as
 * tables in vault HTML (both read `tableStyles`), with column definitions for width, alignment
 * and cell style, and `scope` on header cells.
 *
 * @example
 * <DataTable
 *   columns={[{ header: 'Beat', fit: 'label' }, 'Say', { header: 'ms', align: 'right', variant: 'code' }]}
 *   rows={[['1 · Plain definition', '"The true floor is…"', '15']]}
 * />
 */
export default function DataTable({
  columns,
  rows,
  cellText,
  caption,
  label,
  mono = [],
  minWidth,
  size = 'medium',
  striped = true,
  hover = true,
  stickyHeader = false,
  rowLabels = columns.length > 1,
  sx,
}: Props) {
  const defs = columns.map((c, i): ColumnDef => {
    const def: ColumnDef = isDef(c) ? c : { header: c }
    return def.variant || !mono.includes(i) ? def : { ...def, variant: 'code' }
  })

  // Resolve `auto` fits and default variants once, from each column's text.
  const resolved = defs.map((d, i) => {
    const auto = !d.fit || d.fit === 'auto'
    const texts = rows.map((r, ri) => cellText?.[ri]?.[i] ?? toText(r[i]))
    const opaque = rows.some((r, ri) => r[i] != null && r[i] !== '' && !texts[ri])
    const guess = opaque
      ? { fit: (i === 0 && rowLabels ? 'label' : 'fill') as ColumnFit, numeric: false }
      : classifyColumn(texts.map((x) => x.trim()), { index: i, columns: defs.length, header: toText(d.header) })
    return {
      fit: auto ? guess.fit : (d.fit as ColumnFit),
      align: d.align ?? (auto && guess.numeric ? 'right' : 'left'),
      variant: d.variant ?? (rowLabels && i === 0 ? 'label' : 'default'),
    }
  })

  const columnSx = (i: number) => (t: Theme) => {
    const d = defs[i]
    const css = (v: number | string | undefined) => (typeof v === 'number' ? `${v}px` : v)
    return {
      ...tableStyles(t).cell,
      ...(size === 'small' && { px: 1.25, py: 0.75 }),
      ...tableStyles(t).fit[resolved[i].fit],
      textAlign: resolved[i].align,
      ...(d.width !== undefined && { width: css(d.width) }),
      ...(d.minWidth !== undefined && { minWidth: css(d.minWidth) }),
      ...(d.maxWidth !== undefined && { maxWidth: css(d.maxWidth) }),
    }
  }

  const variantSx = (i: number) => (t: Theme) => {
    switch (resolved[i].variant) {
      case 'label':
        return tableStyles(t).firstCol
      case 'muted':
        return { color: t.vars.palette.text.secondary }
      case 'code':
        return { fontFamily: FONT_MONO, fontSize: '0.8125rem' }
      default:
        return {}
    }
  }

  return (
    <Box
      tabIndex={0}
      role="region"
      aria-label={label ?? (typeof caption === 'string' ? caption : 'Table')}
      // A sticky header needs the page, not the wrapper, to be the scroller.
      sx={[(t) => ({ ...tableStyles(t).wrapper, my: 0, ...(stickyHeader && { overflowX: 'visible' }) }), ...asArray(sx)]}
    >
      <Box component="table" sx={(t) => ({ ...tableStyles(t).table, minWidth: minWidth ?? (defs.length > 2 ? 520 : 320) })}>
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            {defs.map((d, i) => (
              <Box
                key={i}
                component="th"
                scope="col"
                sx={[
                  columnSx(i),
                  (t) => tableStyles(t).th,
                  stickyHeader ? { position: 'sticky', top: HEADER_HEIGHT, zIndex: 1 } : {},
                  ...asArray(d.sx),
                  ...asArray(d.headerSx),
                ]}
              >
                {d.header}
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
                ...(striped && r % 2 === 1 ? tableStyles(t).zebra : {}),
                ...(hover && { '&:hover': tableStyles(t).hover }),
                '&:last-of-type td': { borderBottom: 0 },
              })}
            >
              {row.map((cell, i) => (
                <Box key={i} component="td" sx={[columnSx(i), (t) => tableStyles(t).td, variantSx(i), ...asArray(defs[i]?.sx)]}>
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
