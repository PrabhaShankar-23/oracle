import type { Theme } from '@mui/material/styles'

/**
 * One look for every table on the site — vault HTML (via `articleStyles`) and React tables
 * (via `DataTable`). Built only from theme tokens, so each colour scheme, light or dark, gets
 * a header, zebra rows and hover tint in its own colours.
 *
 * Reading choices:
 * - header: a tinted band with a firm rule under it, sentence case at body weight 600 — no
 *   uppercase, which slows reading of multi-word headers;
 * - zebra rows: a faint wash of the text colour (≈4%), visible on any surface, never louder than the text;
 * - hover: a primary tint so the eye can track one row across wide tables;
 * - first column: the row's label in most vault tables (option, cause, step), so it is set at 500;
 * - numbers line up (tabular figures); cells top-aligned so multi-line rows read from the same line.
 */
export function tableStyles(t: Theme) {
  const v = t.vars.palette
  const mix = (color: string, pct: number, base = 'transparent') => `color-mix(in srgb, ${color} ${pct}%, ${base})`

  return {
    wrapper: {
      my: 2.5,
      overflowX: 'auto',
      borderRadius: '8px',
      border: `1px solid ${v.surface.outlineVariant}`,
      backgroundColor: v.surface.containerLowest,
      WebkitOverflowScrolling: 'touch',
      // A wrapper that scrolls is focusable (see HtmlContent), so keyboard users can scroll it.
      '&:focus-visible': { outline: `2px solid ${v.primary.main}`, outlineOffset: 2 },
    },
    table: {
      width: '100%',
      borderCollapse: 'separate',
      borderSpacing: 0,
      fontSize: '0.875rem',
      lineHeight: 1.55,
      fontVariantNumeric: 'tabular-nums',
      '& caption': {
        captionSide: 'bottom',
        textAlign: 'left',
        px: 1.75,
        py: 1,
        fontSize: '0.8125rem',
        lineHeight: 1.5,
        color: v.text.secondary,
        borderTop: `1px solid ${v.surface.outlineVariant}`,
      },
    },
    th: {
      textAlign: 'left',
      fontWeight: 600,
      fontSize: '0.8125rem',
      letterSpacing: '0.01em',
      color: v.text.primary,
      backgroundColor: mix(v.primary.main, 10, v.surface.containerHigh),
      borderBottom: `2px solid ${mix(v.primary.main, 45, v.surface.outlineVariant)}`,
      verticalAlign: 'bottom',
    },
    cell: {
      px: 1.75,
      py: 1.125,
      verticalAlign: 'top',
      minWidth: { xs: 120, sm: 'auto' },
    },
    td: {
      borderBottom: `1px solid ${mix(v.surface.outlineVariant, 60)}`,
    },
    firstCol: { fontWeight: 500 },
    zebra: { backgroundColor: mix(v.text.primary, 4) },
    hover: { backgroundColor: mix(v.primary.main, 9) },
  }
}

/** The same styles as descendant selectors, for tables inside rendered vault HTML. */
export function htmlTableStyles(t: Theme) {
  const s = tableStyles(t)
  return {
    '& .table-scroll': s.wrapper,
    '& table': s.table,
    '& th, & td': s.cell,
    '& th': s.th,
    '& td': s.td,
    // Row labels: only in tables with a header row and more than one column.
    '& thead + tbody td:first-of-type:not(:only-child)': s.firstCol,
    '& tbody tr:nth-of-type(even)': s.zebra,
    '& tbody tr:hover': s.hover,
    '& tbody tr:last-child td': { borderBottom: 0 },
    '& th code, & td code': { fontSize: '0.8125em', whiteSpace: 'nowrap' },
    '& td > :first-of-type': { mt: 0 },
    '& td > :last-child': { mb: 0 },
  }
}
