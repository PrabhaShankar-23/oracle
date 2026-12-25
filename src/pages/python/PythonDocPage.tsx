import Box from '@mui/material/Box'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState } from 'react'
import VaultDocArticle from '../../components/content/VaultDocArticle'
import { FASTAPI_DOC_SUBTITLES, JAVA_DOC_SUBTITLES, PYTHON_DOC_SUBTITLES, REACT_DOC_SUBTITLES, DBMS_DOC_SUBTITLES, CLOUD_DOC_SUBTITLES, JAVASCRIPT_DOC_SUBTITLES, SPRING_DOC_SUBTITLES, manifest } from '../../content/sections'
import type { AiCodingDoc, PythonDocs } from '../../content/types'
import { HEADER_HEIGHT } from '../../theme/theme'
import NotFoundPage from '../NotFoundPage'

type Level = 'high' | 'medium' | 'low'
const LEVELS: [Level, string][] = [
  ['high', '🔴 High'],
  ['medium', '🟡 Medium'],
  ['low', '🟢 Low'],
]

type Lang = 'python' | 'java' | 'spring' | 'fastapi' | 'react' | 'dbms' | 'devops' | 'javascript'

/** Per language: where the summaries and the page JSON live, and the breadcrumb. */
const SOURCES: Record<Lang, { label: string; path: string; subtitles: Record<string, string>; load: () => Promise<{ default: unknown }> }> = {
  python: {
    label: 'Python',
    path: '/python',
    subtitles: PYTHON_DOC_SUBTITLES,
    load: () => import('../../content/generated/python-docs.json'),
  },
  java: {
    label: 'Java',
    path: '/java',
    subtitles: JAVA_DOC_SUBTITLES,
    load: () => import('../../content/generated/java-docs.json'),
  },
  spring: {
    label: 'Spring',
    path: '/spring',
    subtitles: SPRING_DOC_SUBTITLES,
    load: () => import('../../content/generated/spring-docs.json'),
  },
  fastapi: {
    label: 'FastAPI',
    path: '/fastapi',
    subtitles: FASTAPI_DOC_SUBTITLES,
    load: () => import('../../content/generated/fastapi-docs.json'),
  },
  react: {
    label: 'React',
    path: '/react',
    subtitles: REACT_DOC_SUBTITLES,
    load: () => import('../../content/generated/react-docs.json'),
  },
  dbms: {
    label: 'DBMS',
    path: '/dbms',
    subtitles: DBMS_DOC_SUBTITLES,
    load: () => import('../../content/generated/dbms-docs.json'),
  },
  devops: {
    label: 'DevOps',
    path: '/devops',
    subtitles: CLOUD_DOC_SUBTITLES,
    load: () => import('../../content/generated/devops-docs.json'),
  },
  javascript: {
    label: 'JavaScript',
    path: '/javascript',
    subtitles: JAVASCRIPT_DOC_SUBTITLES,
    load: () => import('../../content/generated/javascript-docs.json'),
  },
}

/** A page that isn't a topic note: a predict-the-output snippet bank (Python or Java), or a pillar's section map. */
export default function PythonDocPage({ slug, lang = 'python' }: { slug: string; lang?: Lang }) {
  const source = SOURCES[lang]
  const [doc, setDoc] = useState<AiCodingDoc | null>(null)
  // Both off by default: every answer stays closed until you open it, one at a time or all at once.
  const [answers, setAnswers] = useState(false)
  const [deeper, setDeeper] = useState(false)
  // Which importance tags to show; turn Low off to revise only High and Medium.
  const [levels, setLevels] = useState<Level[]>(['high', 'medium', 'low'])
  const [shown, setShown] = useState<number | null>(null)
  const body = useRef<HTMLDivElement>(null)

  const summary = { python: manifest.pythonDocs, java: manifest.javaDocs, spring: manifest.springDocs, fastapi: manifest.fastapiDocs, react: manifest.reactDocs, dbms: manifest.dbmsDocs, devops: manifest.cloudDocs, javascript: manifest.javascriptDocs }[lang].find((d) => d.slug === slug)

  useEffect(() => {
    if (!summary) return
    let live = true
    void source.load().then((m) => {
      if (live) setDoc((m.default as PythonDocs).docs.find((d) => d.slug === slug) ?? null)
    })
    return () => {
      live = false
    }
  }, [slug, summary, source])

  // The switches set every toggle at once; single toggles still open and close by hand afterwards.
  useEffect(() => {
    const root = body.current
    if (!root) return
    root.querySelectorAll<HTMLDetailsElement>('details.callout-success').forEach((d) => (d.open = answers))
    root.querySelectorAll<HTMLDetailsElement>('details.callout-example').forEach((d) => (d.open = deeper))
  }, [doc, answers, deeper])

  // Level filter: hide questions whose tag is off, and a section heading whose questions are all hidden.
  useEffect(() => {
    const root = body.current
    if (!root || !doc) return
    let visible = 0
    root.querySelectorAll<HTMLElement>('section.snippet-q').forEach((q) => {
      q.hidden = !levels.includes(q.dataset.level as Level)
      if (!q.hidden) visible++
    })
    root.querySelectorAll<HTMLElement>('h2').forEach((h) => {
      const qs: HTMLElement[] = []
      for (let el = h.nextElementSibling; el && el.tagName !== 'H2'; el = el.nextElementSibling) {
        if (el instanceof HTMLElement && el.classList.contains('snippet-q')) qs.push(el)
      }
      h.hidden = qs.length > 0 && qs.every((q) => q.hidden)
    })
    setShown(visible)
  }, [doc, levels])

  if (!summary) return <NotFoundPage />

  const count = doc ? (doc.html.match(/callout-success/g) ?? []).length : null

  const toolbar = (
    <Box
      sx={(t) => ({
        position: 'sticky',
        top: HEADER_HEIGHT,
        zIndex: 2,
        mb: 3,
        px: 2,
        py: 1,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: 3,
        rowGap: 1,
        borderRadius: 1,
        border: `1px solid ${t.vars.palette.divider}`,
        backgroundColor: t.vars.palette.surface.containerLow,
      })}
    >
      <FormControlLabel
        control={
          <Switch
            checked={answers}
            onChange={(e) => {
              setAnswers(e.target.checked)
              if (!e.target.checked) setDeeper(false)
            }}
          />
        }
        label="Show answers"
        sx={{ mr: 0, whiteSpace: 'nowrap' }}
      />
      <FormControlLabel
        control={
          <Switch
            checked={deeper}
            onChange={(e) => {
              setDeeper(e.target.checked)
              if (e.target.checked) setAnswers(true)
            }}
          />
        }
        label="Show 🔍 Go deeper"
        sx={{ mr: 0, whiteSpace: 'nowrap' }}
      />
      <ToggleButtonGroup
        size="small"
        value={levels}
        onChange={(_, v: Level[]) => v.length > 0 && setLevels(v)}
        aria-label="Show questions by importance"
      >
        {LEVELS.map(([value, label]) => (
          <ToggleButton key={value} value={value} sx={{ px: 1.5, whiteSpace: 'nowrap' }}>
            {label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <Box sx={{ flex: 1 }} />
      {count !== null && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {shown !== null && shown < count ? `${shown} of ${count} questions · ` : ''}
          {answers ? 'answers open' : 'answers closed: predict first'}
        </Typography>
      )}
    </Box>
  )

  return (
    <VaultDocArticle
      crumbs={[{ label: source.label, to: source.path }, { label: summary.title }]}
      title={`${summary.icon} ${summary.title}`.trim()}
      subtitle={source.subtitles[slug] ?? ''}
      headings={summary.headings}
      doc={doc}
      // Only a snippet bank has answers to toggle; a section map is a plain page.
      toolbar={doc && count ? toolbar : null}
      bodyRef={body}
    />
  )
}
