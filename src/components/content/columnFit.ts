/** How a column takes its width. `auto` picks one of the others from the column's text. */
export type ColumnFit = 'content' | 'label' | 'fill'

/** Longest value that still stays on one line. */
const ONE_LINE_MAX = 22
/** Longest value still treated as a row label rather than prose. */
const LABEL_MAX = 48
const NUMERIC = /^[~≈<>≤≥±+\-–−]?\s*[$€₹]?\d[\d.,]*\s*(%|ms|s|x|×|k|K|M|B|GB|MB|KB|tok|tokens)?$/

/** Shared by vault HTML tables (fitColumns) and DataTable columns with `fit: 'auto'`. */
export function classifyColumn(values: string[], ctx: { index: number; columns: number; header: string }) {
  const filled = values.filter(Boolean)
  const longest = Math.max(ctx.header.length, ...filled.map((v) => v.length), 0)
  const numeric = filled.length > 0 && filled.every((v) => NUMERIC.test(v))
  // A table of only short columns has nothing to share space with: let the browser spread it.
  let fit: ColumnFit = 'fill'
  if (longest <= ONE_LINE_MAX && ctx.columns > 1) fit = 'content'
  else if (ctx.index === 0 && longest <= LABEL_MAX) fit = 'label'
  return { fit, numeric }
}
