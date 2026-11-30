import TocIcon from '@mui/icons-material/Toc'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import { useState, type ReactNode, type Ref } from 'react'
import type { Heading, VaultDoc } from '../../content/types'
import { HEADER_HEIGHT } from '../../theme/theme'
import HtmlContent from './HtmlContent'
import PageContainer from './PageContainer'
import PageHeader from './PageHeader'
import TableOfContents from './TableOfContents'
import { useTocRail } from '../../hooks/useTocRail'

type Props = {
  crumbs: { label: string; to?: string }[]
  title: string
  subtitle: string
  /** From the manifest, so the contents rail shows before the article loads. */
  headings: Heading[]
  /** The lazily loaded article; `null` while it loads. */
  doc: Pick<VaultDoc, 'meta' | 'html'> | null
  /** Controls shown above the article body, e.g. answer switches on a drill page. */
  toolbar?: ReactNode
  /** The element that holds the rendered article, for pages that act on its DOM. */
  bodyRef?: Ref<HTMLDivElement>
}

/** A vault prose note as an article: meta box, body, and a contents rail (a drawer below `lg`). */
export default function VaultDocArticle({ crumbs, title, subtitle, headings, doc, toolbar, bodyRef }: Props) {
  const { measure: tocMeasure, rail: tocRail, columns: tocColumns, gap: tocGap } = useTocRail()
  const [tocOpen, setTocOpen] = useState(false)

  return (
    <PageContainer>
      <PageHeader crumbs={crumbs} title={title} subtitle={subtitle}>
        {!tocRail && headings.length > 1 && (
          <Button variant="outlined" startIcon={<TocIcon />} onClick={() => setTocOpen(true)} sx={{ minHeight: 44 }}>
            Contents
          </Button>
        )}
      </PageHeader>

      <Box
        ref={tocMeasure}
        sx={{
          display: 'grid',
          gridTemplateColumns: tocColumns,
          gap: tocGap,
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          {doc?.meta && doc.meta.length > 0 && (
            <Box
              component="aside"
              sx={(t) => ({
                mb: 3,
                p: 2,
                borderRadius: 1,
                borderLeft: `4px solid ${t.vars.palette.primary.main}`,
                backgroundColor: t.vars.palette.surface.containerLow,
                typography: 'body2',
                color: 'text.secondary',
                '& p': { m: 0, mb: 0.5 },
              })}
            >
              {doc.meta.map((line) => (
                <HtmlContent key={line} html={`<p>${line}</p>`} />
              ))}
            </Box>
          )}
          {toolbar}
          <Box ref={bodyRef} sx={toolbar ? { '& [id]': { scrollMarginTop: HEADER_HEIGHT + 80 } } : undefined}>
            {doc && <HtmlContent html={doc.html} />}
          </Box>
        </Box>

        {tocRail && headings.length > 1 && (
          <Box
            component="aside"
            sx={{
              position: 'sticky',
              top: HEADER_HEIGHT + 16,
              alignSelf: 'start',
              maxHeight: `calc(100dvh - ${HEADER_HEIGHT + 32}px)`,
              overflowY: 'auto',
            }}
          >
            <TableOfContents headings={headings} />
          </Box>
        )}
      </Box>

      {!tocRail && (
        <Drawer
          anchor="right"
          open={tocOpen}
          onClose={() => setTocOpen(false)}
          slotProps={{ paper: { sx: { width: 'min(340px, 88vw)', borderRadius: '6px 0 0 6px', py: 2, px: 1 } } }}
        >
          <TableOfContents headings={headings} onNavigate={() => setTocOpen(false)} />
        </Drawer>
      )}
    </PageContainer>
  )
}
