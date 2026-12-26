import type { SxProps, Theme } from '@mui/material/styles'
import { FONT_MONO } from '../../theme/theme'
import { htmlTableStyles } from './tableStyles'

/** Typography and component styles for vault HTML, expressed in theme tokens. */
export const articleStyles: SxProps<Theme> = (t) => {
  const v = t.vars.palette
  const tone = (color: string, container: string) => ({
    borderLeftColor: color,
    backgroundColor: container,
    '& .label': { color },
  })

  return {
    minWidth: 0,
    color: v.text.primary,
    ...t.typography.body1,
    overflowWrap: 'anywhere',

    '& h2': {
      ...t.typography.h4,
      mt: 6,
      mb: 2,
      pt: 1,
      borderTop: `1px solid ${v.divider}`,
    },
    '& > h2:first-of-type': { mt: 2, borderTop: 0 },
    // Default dark scheme (GitHub Dark Dimmed): semibold headings, as in GitHub's Markdown preview.
    '[data-mui-color-scheme="dark"] & :is(h2, h3, h4)': { fontWeight: 600 },
    '& h3': { ...t.typography.h6, mt: 4, mb: 1.5 },
    '& h4': { ...t.typography.subtitle1, mt: 3, mb: 1 },
    '& p': { my: 1.5 },
    '& ul, & ol': { pl: 3, my: 1.5 },
    '& li': { my: 0.5 },
    '& li > p': { my: 0.5 },
    '& hr': { border: 0, borderTop: `1px solid ${v.divider}`, my: 4 },
    '& a': { color: v.primary.main, textUnderlineOffset: '3px', textDecorationThickness: '1px' },
    '& strong, & b': { fontWeight: 600 },
    '& img': { maxWidth: '100%', height: 'auto' },
    // draw.io pictures, placed inline by the ingest. Their colours are light-dark() pairs, so colour-scheme picks the
    // half that matches the site's theme. Below ~560px the text would be too small, so the figure scrolls instead.
    '& .drawio-fig': { margin: '20px 0', overflowX: 'auto', textAlign: 'center' },
    '& .drawio-fig svg': { colorScheme: 'light', maxWidth: '100%', minWidth: 560, height: 'auto' },
    '& .drawio-fig foreignObject div': { fontFamily: 'inherit !important' },
    '[data-mui-color-scheme="dark"] & .drawio-fig svg, [data-mui-color-scheme="forest"] & .drawio-fig svg': { colorScheme: 'dark' },
    '& blockquote': {
      m: 0,
      my: 2,
      pl: 2,
      borderLeft: `4px solid ${v.surface.outlineVariant}`,
      color: v.text.secondary,
    },

    // Inline code
    '& :not(pre) > code': {
      fontFamily: FONT_MONO,
      fontSize: '0.875em',
      px: 0.75,
      py: 0.25,
      borderRadius: '4px',
      backgroundColor: v.surface.containerHigh,
    },

    // Tier chips from vault index notes: [C] core, [I] important, [B] breadth
    '& .tier': {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: 18,
      height: 18,
      mr: 0.75,
      borderRadius: '50%',
      fontFamily: FONT_MONO,
      fontSize: '0.6875rem',
      fontWeight: 700,
      verticalAlign: 'text-bottom',
    },
    '& .tier-core': { backgroundColor: v.container.primary, color: v.container.onPrimary },
    '& .tier-important': { backgroundColor: v.container.tertiary, color: v.container.onTertiary },
    '& .tier-breadth': { border: `1px solid ${v.surface.outlineVariant}`, color: v.text.secondary },

    // Code blocks
    '& pre': {
      position: 'relative',
      my: 2.5,
      p: 2,
      pr: { xs: 2, sm: 9 },
      overflowX: 'auto',
      borderRadius: 1,
      backgroundColor: v.surface.containerHighest,
      fontFamily: FONT_MONO,
      fontSize: { xs: '0.78rem', sm: '0.8125rem' },
      lineHeight: 1.6,
      WebkitOverflowScrolling: 'touch',
    },
    '& pre code': { fontFamily: 'inherit', background: 'none', p: 0 },
    '& .copy-btn': {
      position: 'absolute',
      top: 8,
      right: 8,
      display: { xs: 'none', sm: 'inline-flex' },
      font: 'inherit',
      fontFamily: t.typography.fontFamily,
      fontSize: '0.75rem',
      fontWeight: 500,
      px: 1.5,
      py: 0.5,
      borderRadius: '4px',
      border: `1px solid ${v.surface.outlineVariant}`,
      backgroundColor: v.surface.container,
      color: v.text.secondary,
      cursor: 'pointer',
      '&:hover': { color: v.primary.main, borderColor: v.primary.main },
    },

    // Syntax highlighting (highlight.js classes)
    '& .hljs-keyword, & .hljs-built_in, & .hljs-type': { color: v.primary.main },
    '& .hljs-string, & .hljs-regexp': { color: v.success.main },
    '& .hljs-number, & .hljs-literal': { color: v.tertiary.main },
    '& .hljs-comment': { color: v.text.secondary, fontStyle: 'italic' },
    '& .hljs-title, & .hljs-title.function_, & .hljs-title.class_': { color: v.warning.main },
    '& .hljs-meta, & .hljs-attr, & .hljs-variable': { color: v.secondary.main },

    // Tables — one look site-wide (tableStyles.ts); scroll sideways inside their wrapper on narrow screens
    ...htmlTableStyles(t),

    // Recall tables: optional practice mode
    '&.hide-recall .recall-tbl td:last-child': {
      cursor: 'pointer',
      filter: 'blur(6px)',
      userSelect: 'none',
      transition: 'filter 150ms ease',
    },
    '&.hide-recall .recall-tbl td:last-child.revealed': { filter: 'none', userSelect: 'auto' },

    // Callouts
    '& .callout': {
      my: 2.5,
      px: 2,
      py: 1.5,
      borderRadius: '4px 6px 6px 4px',
      borderLeft: '4px solid',
      ...tone(v.primary.main, v.surface.container),
      '& > :last-child': { mb: 0 },
      '& > p:first-of-type': { mt: 0.5 },
    },
    '& .callout .label': { display: 'block', ...t.typography.overline, fontWeight: 700 },
    '& .callout.insight': tone(v.primary.main, v.container.primary),
    '& .callout.tip': tone(v.success.main, v.surface.container),
    '& .callout.warn': tone(v.warning.main, v.surface.container),
    '& .callout.trap': tone(v.error.main, v.container.error),

    // Figures and diagrams
    '& figure': {
      mx: 0,
      my: 3,
      p: { xs: 1.5, sm: 2.5 },
      borderRadius: 1,
      border: `1px solid ${v.surface.outlineVariant}`,
      backgroundColor: v.surface.containerLowest,
      overflowX: 'auto',
    },
    // Vault charts (```chart → src/lib/chart.ts). Laid out at 720px (1:1 at full width) and only
    // scaled down; below ~480px the figure scrolls rather than shrinking the labels past legibility.
    '& .vault-chart': { minHeight: 120 },
    '& svg.chart': { display: 'block', width: '100%', minWidth: 480, maxWidth: 720, height: 'auto', mx: 'auto' },
    '& .chart-legend': {
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: '6px 20px',
      mt: 1,
      fontSize: '0.8125rem',
      color: v.text.secondary,
      '& span': { display: 'inline-flex', alignItems: 'center', gap: '8px' },
      '& i': { width: 10, height: 10, borderRadius: '50%', display: 'inline-block' },
      '& i[data-dashed]': { width: 16, height: 3, borderRadius: 2 },
    },
    // Experiment cards (ingest: promoteExperimentBlocks): one bordered card, a tagged, titled
    // section per experiment, divided by hairlines.
    '& .exp-list': {
      my: 2.5,
      px: { xs: 2, sm: 3 },
      borderRadius: 1,
      border: `1px solid ${v.surface.outlineVariant}`,
      backgroundColor: v.surface.containerLowest,
    },
    '& .exp': { py: 2.5 },
    '& .exp + .exp': { borderTop: `1px solid ${v.divider}` },
    '& .exp > :last-child': { mb: 0 },
    '& .exp-tag': {
      display: 'inline-block',
      px: 1.25,
      py: 0.25,
      borderRadius: '999px',
      fontSize: '0.8125rem',
      fontWeight: 500,
      color: v.success.main,
      backgroundColor: `color-mix(in srgb, ${v.success.main} 14%, transparent)`,
    },
    '& .exp-title': { ...t.typography.h6, fontWeight: 700, mt: 1.25, mb: 1 },
    '& .exp-best': { ...t.typography.body2, color: v.text.secondary, mt: 1.5 },
    // Hand-drawn vault SVG (`<svg class="dgm">`, model answers). The file carries neutral fallback
    // colours for Obsidian; here the semantic classes take the theme's. Below ~480px it scrolls
    // inside its figure rather than shrinking the labels past legibility.
    '& svg.dgm': { display: 'block', width: '100%', minWidth: 480, maxWidth: 720, height: 'auto', mx: 'auto', color: v.text.primary },
    '& .dgm-a': { stroke: v.primary.main },
    '& .dgm-a-label, & .dgm-a-dot': { fill: v.primary.main },
    '& .dgm-b': { stroke: v.warning.main },
    '& .dgm-b-label, & .dgm-b-dot': { fill: v.warning.main },
    '& .dgm-bad': { fill: v.error.main, fillOpacity: 0.12 },
    '& .dgm-ok': { fill: v.success.main, fillOpacity: 0.12 },
    // Flow chains (ingest: promoteFlowChains): a one-line "A ─▶ B ─▶ C" sequence drawn as step chips.
    '& .flow-chain': { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 6px', my: 1.75 },
    '& .flow-label': { fontSize: '0.8125rem', color: v.text.secondary, mr: 0.5, '& strong': { fontWeight: 600 } },
    '& .flow-step': {
      px: 1.25,
      py: 0.5,
      borderRadius: '8px',
      fontSize: '0.875rem',
      lineHeight: 1.35,
      border: `1px solid ${v.surface.outlineVariant}`,
      backgroundColor: v.surface.containerHigh,
      overflowWrap: 'anywhere',
      '& strong': { fontWeight: 600 },
    },
    // the step in bold is "you are here" (the Stage line) or the one that matters
    '& .flow-step:has(> strong:only-child)': {
      backgroundColor: v.container.primary,
      color: v.container.onPrimary,
      borderColor: v.primary.main,
    },
    '& .flow-arrow': { color: v.text.secondary, fontSize: '0.8125rem', whiteSpace: 'nowrap', '&::before': { content: '"→"' } },
    '& .flow-arrow[data-label]::before': { content: 'attr(data-label) " →"', fontStyle: 'italic' },
    '& .flow-note': { fontSize: '0.75rem', color: v.text.secondary, ml: 0.5, px: 1, py: 0.25, borderRadius: '999px', border: `1px dashed ${v.surface.outlineVariant}` },
    '& .mermaid': { display: 'flex', justifyContent: 'center', minHeight: 60, color: 'transparent' },
    '& .mermaid svg': { maxWidth: '100%', height: 'auto' },
    '& .mermaid:has(svg)': { color: 'inherit' },
    // too wide even top-to-bottom: readable size, scroll sideways (see lib/mermaid.ts)
    '& .mermaid.mermaid-wide': { justifyContent: 'flex-start', overflowX: 'auto', pb: 1 },
    '& .mermaid-error': { color: v.text.secondary, whiteSpace: 'pre-wrap', fontFamily: FONT_MONO, fontSize: '0.75rem' },
    '& figcaption': {
      mt: 1.5,
      pt: 1.25,
      borderTop: `1px dashed ${v.surface.outlineVariant}`,
      ...t.typography.body2,
      color: v.text.secondary,
    },

    '& details': {
      my: 1.5,
      px: 2,
      py: 1,
      borderRadius: 1,
      border: `1px solid ${v.surface.outlineVariant}`,
    },
    '& summary': { cursor: 'pointer', fontWeight: 500, minHeight: 32, display: 'list-item' },
    // Snippet-bank answers (Obsidian callouts): the answer is a closed toggle, and its "Go deeper" a tinted one inside.
    '& details.callout-example': { backgroundColor: v.surface.containerLow, '& > summary': { color: v.primary.main } },

    // A vault note that isn't published on the site yet — readable, but deliberately not a link.
    '& .vault-ref': {
      ...t.typography.body2,
      px: 0.75,
      py: '1px',
      borderRadius: '4px',
      backgroundColor: v.surface.containerHigh,
      color: v.text.secondary,
      overflowWrap: 'anywhere',
    },
  }
}
