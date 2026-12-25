import BusinessOutlined from '@mui/icons-material/BusinessOutlined'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Link from '@mui/material/Link'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Select from '@mui/material/Select'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useMemo, useState } from 'react'
import { Link as RouterLink } from 'react-router'
import DataTable from '../../components/content/DataTable'
import PageContainer from '../../components/content/PageContainer'
import PageHeader from '../../components/content/PageHeader'
import data from '../../content/generated/game-day-industry.json'
import type { GameDayIndustry } from '../../content/types'
import { READING_MAX_WIDTH } from '../../theme/theme'
import AskedAt from './AskedAt'

const industry = data as GameDayIndustry
type Row = GameDayIndustry['questions'][number]

type Filters = { company: string; topic: string; round: string; level: string }
const EMPTY: Filters = { company: '', topic: '', round: '', level: '' }

const LEVEL_ORDER = ['Easy', 'Medium', 'Hard']
const byLevel = (a: string, b: string) =>
  (LEVEL_ORDER.indexOf(a) + 1 || 99) - (LEVEL_ORDER.indexOf(b) + 1 || 99) || a.localeCompare(b)
const distinct = (xs: (string | undefined)[], sort?: (a: string, b: string) => number) =>
  [...new Set(xs.filter((x): x is string => !!x))].sort(sort ?? ((a, b) => a.localeCompare(b, undefined, { numeric: true })))

const topics = [...new Map(industry.questions.map((q) => [q.topic, q.topicTitle])).entries()]
  .map(([slug, title]) => ({ slug, title, count: industry.questions.filter((q) => q.topic === slug).length }))
  .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title))
const rounds = distinct(industry.questions.flatMap((q) => q.askedAt.map((a) => a.round)))
const levels = distinct(industry.questions.flatMap((q) => q.askedAt.map((a) => a.level)), byLevel)

// A row passes when one of its Asked-at lines matches every company / round / level filter.
const matches = (q: Row, f: Filters) =>
  (!f.topic || q.topic === f.topic) &&
  (!(f.company || f.round || f.level) ||
    q.askedAt.some(
      (a) =>
        (!f.company || a.companies.some((c) => c.company === f.company)) &&
        (!f.round || a.round === f.round) &&
        (!f.level || a.level === f.level),
    ))

const questionPath = (q: Row) => `/game-day/recall/${q.topic}#${q.id}`

export default function GameDayIndustryPage() {
  const [filters, setFilters] = useState<Filters>(EMPTY)
  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }))
  const filtered = Object.values(filters).some(Boolean)

  const rows = useMemo(
    () =>
      industry.questions
        .filter((q) => matches(q, filters))
        .sort((a, b) => b.asks - a.asks || a.topicTitle.localeCompare(b.topicTitle) || a.number - b.number),
    [filters],
  )

  // Company counts follow the other filters, so "who asks RAG in R2" reads straight off the table.
  const companies = useMemo(() => {
    const counts = new Map<string, { asks: number; questions: Set<string> }>()
    for (const q of industry.questions) {
      if (!matches(q, { ...filters, company: '' })) continue
      for (const a of q.askedAt) {
        if ((filters.round && a.round !== filters.round) || (filters.level && a.level !== filters.level)) continue
        for (const { company } of a.companies) {
          const c = counts.get(company) ?? { asks: 0, questions: new Set<string>() }
          c.asks += 1
          c.questions.add(q.id)
          counts.set(company, c)
        }
      }
    }
    return [...counts.entries()]
      .map(([company, c]) => ({ company, asks: c.asks, questions: c.questions.size }))
      .sort((a, b) => b.asks - a.asks || a.company.localeCompare(b.company))
  }, [filters])

  const { totals } = industry

  return (
    <PageContainer>
      <PageHeader
        crumbs={[{ label: 'Game Day', to: '/game-day' }, { label: 'Asked in industry' }]}
        title="Asked in industry"
        subtitle="Recall questions reported from real 2026 interview loops: who asked, for which role, in which round and at what level. Open one to answer it on its recall page."
      >
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Chip size="small" color="primary" label={`${totals.questions} questions`} />
          <Chip size="small" variant="outlined" label={`${totals.asks} times asked`} />
          <Chip size="small" variant="outlined" label={`${totals.companies} companies`} />
          <Chip size="small" variant="outlined" label={`${topics.length} recall topics`} />
        </Stack>
      </PageHeader>

      <Box sx={{ maxWidth: READING_MAX_WIDTH }}>
        <Paper
          variant="outlined"
          sx={(t) => ({
            p: { xs: 1.5, sm: 2 },
            mb: 3,
            backgroundColor: t.vars.palette.surface.container,
            borderColor: t.vars.palette.surface.outlineVariant,
          })}
        >
          <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <FilterSelect
              id="industry-company"
              label="Company"
              value={filters.company}
              onChange={(company) => set({ company })}
              options={industry.companies.map((c) => ({ value: c.company, label: `${c.company} · ${c.asks}` }))}
            />
            <FilterSelect
              id="industry-topic"
              label="Recall topic"
              value={filters.topic}
              onChange={(topic) => set({ topic })}
              options={topics.map((t) => ({ value: t.slug, label: `${t.title} · ${t.count}` }))}
            />
            <FilterSelect id="industry-round" label="Round" value={filters.round} onChange={(round) => set({ round })} options={rounds.map((r) => ({ value: r, label: r }))} />
            <FilterSelect id="industry-level" label="Level" value={filters.level} onChange={(level) => set({ level })} options={levels.map((l) => ({ value: l, label: l }))} />
          </Box>
          <Stack direction="row" spacing={1} sx={{ mt: 1.5, alignItems: 'center' }}>
            <Chip size="small" label={`${rows.length} / ${totals.questions} questions`} color={filtered ? 'primary' : 'default'} />
            {filtered && (
              <Button size="small" startIcon={<RestartAltIcon />} onClick={() => setFilters(EMPTY)} sx={{ minHeight: 44 }}>
                Reset
              </Button>
            )}
          </Stack>
        </Paper>

        <Typography variant="h5" component="h2" id="questions" sx={{ mb: 1.5, pb: 1, borderBottom: 1, borderColor: 'divider' }}>
          Questions
        </Typography>
        {rows.length === 0 ? (
          <Typography color="text.secondary" sx={{ mb: 4 }}>
            No question matches these filters.
          </Typography>
        ) : (
          <DataTable
            label="Questions asked in industry"
            minWidth={560}
            rowLabels={false}
            columns={[
              { header: 'Question', fit: 'fill' },
              { header: 'Asked at', fit: 'fill', minWidth: 200 },
              { header: 'Times', align: 'right', fit: 'content' },
            ]}
            rows={rows.map((q) => [
              <Box key="q">
                <Link component={RouterLink} to={questionPath(q)} underline="hover" sx={{ fontWeight: 500 }}>
                  {q.text}
                </Link>
                <Typography variant="caption" component="div" sx={{ color: 'text.secondary', mt: 0.25 }}>
                  <Link component={RouterLink} to={`/game-day/recall/${q.topic}`} color="inherit" underline="hover">
                    {q.topicTitle}
                  </Link>
                  {` · Q${q.number}${q.suffix ?? ''} · band ${q.band}`}
                </Typography>
              </Box>,
              q.askedAt.length > 0 ? (
                <AskedAt key="a" entries={q.askedAt} />
              ) : (
                <Typography key="a" variant="caption" color="text.secondary">
                  Named loop, Aug 2026 trend scan
                </Typography>
              ),
              q.asks || '—',
            ])}
            sx={{ mb: 5 }}
          />
        )}

        <Typography variant="h5" component="h2" id="companies" sx={{ mb: 1.5, pb: 1, borderBottom: 1, borderColor: 'divider' }}>
          Companies
        </Typography>
        <DataTable
          label="Times asked per company"
          size="small"
          minWidth={320}
          columns={[
            { header: 'Company', fit: 'fill' },
            { header: 'Times asked', align: 'right', fit: 'content' },
            { header: 'Questions', align: 'right', fit: 'content' },
          ]}
          cellText={companies.map((c) => [c.company, String(c.asks), String(c.questions)])}
          rows={companies.map((c) => [
            <Link
              key="c"
              component="button"
              type="button"
              underline="hover"
              onClick={() => set({ company: filters.company === c.company ? '' : c.company })}
              sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, textAlign: 'left', fontWeight: filters.company === c.company ? 700 : 500, minHeight: 28 }}
            >
              <BusinessOutlined sx={{ fontSize: '1rem' }} />
              {c.company}
            </Link>,
            c.asks,
            c.questions,
          ])}
          caption="Pick a company to filter the questions. Counts follow the topic, round and level filters."
        />
      </Box>
    </PageContainer>
  )
}

function FilterSelect({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <FormControl size="small" fullWidth>
      <InputLabel id={`${id}-label`}>{label}</InputLabel>
      <Select labelId={`${id}-label`} label={label} value={value} onChange={(e) => onChange(e.target.value)} sx={{ minHeight: 44 }}>
        <MenuItem value="">Any {label.toLowerCase()}</MenuItem>
        {options.map((o) => (
          <MenuItem key={o.value} value={o.value}>
            {o.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  )
}
