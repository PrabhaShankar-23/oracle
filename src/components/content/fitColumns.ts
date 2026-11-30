import { classifyColumn, type ColumnFit } from './columnFit'

const CLASS: Record<ColumnFit, string | null> = { content: 'tc-content', label: 'tc-label', fill: null }

/**
 * Vault tables carry no column hints, so each column is sized from its own text: short values
 * stay on one line, a first column of short labels keeps a readable width, numbers align right,
 * and prose takes the rest. Same rules as `DataTable`'s `fit: 'auto'`.
 */
export function fitColumns(table: HTMLTableElement) {
  const rows = [...table.rows]
  const width = Math.max(0, ...rows.map((r) => r.cells.length))
  if (width < 2) return
  // Skip tables with merged cells: a column index wouldn't mean one column.
  if (rows.some((r) => [...r.cells].some((c) => c.colSpan > 1))) return

  for (let col = 0; col < width; col++) {
    const body = rows.filter((r) => r.parentElement?.tagName !== 'THEAD').map((r) => r.cells[col]).filter(Boolean)
    const head = rows.find((r) => r.parentElement?.tagName === 'THEAD')?.cells[col]
    if (body.some((c) => c.querySelector('pre, figure, ul, ol'))) continue
    const { fit, numeric } = classifyColumn(
      body.map((c) => c.textContent?.trim() ?? ''),
      { index: col, columns: width, header: head?.textContent?.trim() ?? '' },
    )
    const cls = CLASS[fit]
    for (const cell of [head, ...body]) {
      if (!cell) continue
      if (cls) cell.classList.add(cls)
      if (numeric) cell.classList.add('tc-num')
    }
  }
}
