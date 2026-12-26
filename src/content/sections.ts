/**
 * Site map. Every section in the notes vault is listed here: DSA first, then vault folder order
 * (01-System Design, 02-Interview, 05-AI-ML, …). The sidebar shows them in exactly this order.
 * A section with `pages: []` shows as "Soon" in the nav — add pages as notes move over.
 */
import type { SvgIconComponent } from '@mui/icons-material'
import AccountTreeOutlined from '@mui/icons-material/AccountTreeOutlined'
import AutoAwesomeOutlined from '@mui/icons-material/AutoAwesomeOutlined'
import RocketLaunchOutlined from '@mui/icons-material/RocketLaunchOutlined'
import BoltOutlined from '@mui/icons-material/BoltOutlined'
import CloudOutlined from '@mui/icons-material/CloudOutlined'
import CoffeeOutlined from '@mui/icons-material/CoffeeOutlined'
import DataObjectOutlined from '@mui/icons-material/DataObjectOutlined'
import ForumOutlined from '@mui/icons-material/ForumOutlined'
import HubOutlined from '@mui/icons-material/HubOutlined'
import JavascriptOutlined from '@mui/icons-material/JavascriptOutlined'
import PsychologyOutlined from '@mui/icons-material/PsychologyOutlined'
import RecordVoiceOverOutlined from '@mui/icons-material/RecordVoiceOverOutlined'
import StorageOutlined from '@mui/icons-material/StorageOutlined'
import TerminalOutlined from '@mui/icons-material/TerminalOutlined'
import WebOutlined from '@mui/icons-material/WebOutlined'
import manifestJson from './generated/manifest.json'
import { playbookIndex } from './playbookIndex'
import { shortTitle } from './titles'
import type { Manifest } from './types'

export const manifest = manifestJson as Manifest

/** A chapter's label with its folder number, so the reading order is visible: `05 Turn-taking`. */
const numbered = (section: string, title: string) => {
  const n = /^(\d+)-/.exec(section)?.[1]
  return n ? `${n} ${title}` : title
}

const UTILS_LABEL = { python: 'Python helpers', java: 'Java helpers' }

export type NavPage = {
  title: string
  path: string
  description?: string
  /** Pages with the same group are listed together under a sub-heading. */
  group?: string
  /** Optional second level inside a group, for groups large enough to need one. */
  subgroup?: string
  /** Reading-order label shown before the title (`023`), from the vault's numbering. */
  order?: string
}

export type Section = {
  id: string
  title: string
  path: string
  description: string
  icon: SvgIconComponent
  pages: NavPage[]
}

/**
 * Recall files as one flat, numbered list in study order: Python and FastAPI first, then AI/ML from
 * fundamentals up (ML/DL → LLMs → RAG → agents → safety → serving), then the rest of the backend and
 * front-end. Unknown slugs go at the end so a new vault file still shows up; add its slug here.
 */
const RECALL_ORDER = [
  // Python backend
  'python', 'fastapi',
  // AI / ML, fundamentals up
  'ml-dl', 'nlp-classical', 'llm-foundations', 'prompt-engineering', 'rag', 'agentic-ai',
  'mcp-context-engineering', 'ai-safety-security-quality', 'llm-serving-inference', 'real-time-systems',
  // Other backend
  'databases', 'java-spring',
  // Front-end
  'react',
  // Own system, defended
  'utkarsh-architecture',
]

function recallInOrder() {
  const rank = (slug: string) => {
    const i = RECALL_ORDER.indexOf(slug)
    return i === -1 ? RECALL_ORDER.length : i
  }
  return [...manifest.gameDay].sort((a, b) => rank(a.slug) - rank(b.slug) || a.number - b.number)
}

/** Subtitles for the AI coding notes — shown on the page header and the section card. */
export const AI_CODING_SUBTITLES: Record<string, string> = {
  checklist: 'Priority-ordered from-scratch implementations for GenAI and agentic architect rounds.',
  practice: '17 hands-on problems: task, how to do it, run code, follow-ups with cues.',
}

/** Subtitles for the Java drill pages. */
export const JAVA_DOC_SUBTITLES: Record<string, string> = {
  'snippet-questions': '129 predict-the-output questions, every output run on JDK 25. Answers and the 🔍 Go deeper explanations stay closed until you open them.',
  'section-map': 'The twelve sections, what each owns across Java and Spring, every note by tier, content gaps and open corrections.',
}

/** Subtitles for the FastAPI and React pages that aren't topic notes. */
export const FASTAPI_DOC_SUBTITLES: Record<string, string> = {
  'section-map': 'The ten sections, what each owns across FastAPI and Python, every note by tier, design drills, content gaps and open corrections.',
}
export const DBMS_DOC_SUBTITLES: Record<string, string> = {
  'section-map': 'The six sections from query writing to data-system choices, every note by tier and stage, cross-pillar owners and content gaps.',
}
export const CLOUD_DOC_SUBTITLES: Record<string, string> = {
  'section-map': 'Containers to MLOps: what each section owns, the Kubernetes notes by tier and stage, cross-pillar owners and content gaps.',
}
export const JAVASCRIPT_DOC_SUBTITLES: Record<string, string> = {
  'section-map': 'The eight sections from execution model to TypeScript, every note by tier and stage, cross-pillar owners and content gaps.',
  'tricky-snippets': 'Short predict-the-output snippets on the event loop, this, hoisting, coercion and prototypes.',
  'question-map': 'The questions JavaScript interviews keep returning to, and the concept behind each.',
}
export const REACT_DOC_SUBTITLES: Record<string, string> = {
  'section-map': 'The eighteen sections, what each owns across React, Next.js and the neighbouring pillars, every note by tier, content gaps and open corrections.',
}

/** Subtitles for the Spring pages that aren't topic notes. */
export const SPRING_DOC_SUBTITLES: Record<string, string> = {
  'section-map': 'The nine sections, what each owns across Spring and Java, every note by tier, content gaps and open corrections.',
}

/** Subtitles for the Python drill pages that aren't topic notes. */
export const PYTHON_DOC_SUBTITLES: Record<string, string> = {
  'snippet-questions': '162 predict-the-output questions. Answers and the 🔍 Go deeper explanations stay closed until you open them.',
}

/** Stand-alone System Design articles in one sidebar group, in the ingest's order. */
function sdDocPages(group: string): NavPage[] {
  return manifest.sdDocs
    .filter((d) => d.group === group)
    .map((d) => ({ title: d.title, path: `/system-design/docs/${d.slug}`, description: d.description, group: d.group, subgroup: d.subgroup }))
}

const LEGACY = 'Legacy (before Dec 2026)'

/** The pre-restructure LLD series, its pattern catalogue right after the design-patterns chapter. Kept as the Legacy group. */
function lldPages(): NavPage[] {
  const notes: NavPage[] = manifest.lld.map((n) => ({
    title: n.title,
    path: `/system-design/lld/${n.slug}`,
    description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Medium'} architect relevance.`,
    group: LEGACY,
    subgroup: `LLD · ${numbered(n.section, n.sectionTitle)}`,
    order: n.order,
  }))
  const catalogue = sdDocPages(LEGACY)
    .filter((p) => p.subgroup === 'Pattern catalogue')
    .map((p) => ({ ...p, subgroup: 'LLD · 03 Pattern catalogue' }))
  const at = notes.map((p) => p.subgroup).lastIndexOf(`LLD · ${numbered('03-design-patterns', 'Design patterns')}`)
  return at < 0 ? [...notes, ...catalogue] : [...notes.slice(0, at + 1), ...catalogue, ...notes.slice(at + 1)]
}

/** Design pagers (restructure v1): one sidebar group per vault folder (`04 HLD`), one subgroup per topic. */
const PAGER_ROOTS: Record<string, string> = { '02-lld': 'LLD', '03-boundaries': 'Boundaries', '04-hld': 'HLD', '05-security': 'Security', '09-communication': 'Communication' }
function pagerPages(root: string): NavPage[] {
  return manifest.pagers
    .filter((n) => n.section.startsWith(root))
    .map((n) => {
      const topic = n.section.slice(root.length + 1)
      return {
        title: n.title.replace(/:.*$/, ''),
        path: `/system-design/pagers/${n.slug}`,
        description: `${n.tier} · ${n.priority ?? ''} · ${n.title}`,
        group: numbered(root, PAGER_ROOTS[root]),
        subgroup: topic ? numbered(topic, n.sectionTitle) : undefined,
        order: n.order,
      }
    })
}

export const sections: Section[] = [
  {
    id: 'dsa',
    title: 'DSA',
    path: '/dsa',
    description: 'Pattern-first data structures and algorithms.',
    icon: DataObjectOutlined,
    pages: [
      {
        title: 'Practice list',
        path: '/dsa/practice',
        description: `${manifest.dsaPractice.total} problems in solve order — ${manifest.dsaPractice.l1} marked L1 to do first. Tick them off as you solve them cold.`,
        group: 'Practice',
      },
      {
        title: 'Cold recall',
        path: '/dsa/cold-recall',
        description: `${manifest.dsa.problems.length} problems across ${manifest.dsa.patterns.length} patterns — state, invariant, approaches, code.`,
        group: 'Recall',
      },
      {
        title: 'Thinking playbook',
        path: '/dsa/playbook',
        description: `${playbookIndex.length} rituals — sizing from constraints, invariants, pre-checks, the dry run and what to say out loud.`,
        group: 'Toolkits',
      },
      {
        title: 'Python helpers',
        path: '/dsa/python-utils',
        description: 'py_dsa_utils — syntax sheet, imports and copy-paste helpers for every pattern.',
        group: 'Toolkits',
      },
      {
        title: 'Java helpers',
        path: '/dsa/java-utils',
        description: 'JavaDsaUtils — the same toolkit in Java, with a syntax sheet and self-tests.',
        group: 'Toolkits',
      },
    ],
  },
  {
    id: 'system-design',
    title: 'System Design',
    path: '/system-design',
    description: 'Design pagers (one concept, one home) for LLD, boundaries, HLD, security and communication, plus networking, agentic design, case studies and voice AI.',
    icon: AccountTreeOutlined,
    // Groups carry the vault folder's number (01-Networking, 03-boundaries, 04-hld…); the pre-Dec 2026 pages sit in Legacy, last.
    pages: [
      ...sdDocPages('00 Design index'),
      ...manifest.networking.map((n) => ({
        title: n.title,
        path: `/system-design/networking/${n.slug}`,
        description: `${n.tier} · ${n.relevance ?? 'Medium'} architect relevance.`,
        group: '01 Networking',
        subgroup: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
      ...pagerPages('02-lld'),
      ...pagerPages('03-boundaries'),
      ...pagerPages('04-hld'),
      ...pagerPages('05-security'),
      ...manifest.aiSystems.map((d) => ({
        title: 'Index — all 15 sections',
        path: `/system-design/ai-systems/${d.slug}`,
        description: 'Design-round view of agents: decisions, budgets and failure stories, 15 sections.',
        group: '06 Agentic system design',
      })),
      ...manifest.agenticDecisions.map((d) => ({
        title: d.title,
        path: `/system-design/agentic-design/${d.slug}`,
        description: `${d.tier} · ${d.relevance ?? 'Medium'} round relevance.`,
        group: '06 Agentic system design',
        subgroup: numbered(d.section, d.sectionTitle),
        order: d.order,
      })),
      {
        title: 'Case studies overview',
        path: '/system-design/case-studies',
        description: 'How the five problems relate, and the order to read them in.',
        group: '07 Case studies',
      },
      ...manifest.caseStudies.map((s) => ({
        title: shortTitle(s.title),
        path: `/system-design/case-studies/${s.slug}`,
        description: s.summary,
        group: '07 Case studies',
      })),
      ...manifest.voice.map((n) => ({
        title: n.title,
        path: `/system-design/voice/${n.slug}`,
        description: [n.tier, n.category].filter(Boolean).join(' · '),
        group: '08 Voice AI',
        subgroup: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
      ...pagerPages('09-communication'),
      ...lldPages(),
      ...sdDocPages(LEGACY).filter((p) => p.subgroup !== 'Pattern catalogue').map((p) => ({ ...p, subgroup: p.subgroup === 'LLD' ? 'LLD · reference' : p.subgroup })),
      {
        title: 'WebRTC revision cards',
        path: '/system-design/webrtc',
        description: 'Sixteen cards: signaling, ICE, DTLS/SRTP, SFUs and scaling tiers.',
        group: LEGACY,
        subgroup: 'HLD',
      },
    ],
  },
  {
    id: 'projects',
    title: 'Projects',
    path: '/projects',
    description: 'What I built and why: Utkarsh, the multi-agent voice interviewer (agent graph, voice pipeline, decisions), and the calling agent next.',
    icon: RocketLaunchOutlined,
    pages: manifest.projectDocs.map((d) => ({
      title: d.title,
      path: `/projects/utkarsh/${d.slug}`,
      description: d.description,
      group: `Utkarsh · ${d.group}`,
    })),
  },
  {
    id: 'game-day',
    title: 'Game Day',
    path: '/game-day',
    description: `${manifest.gameDay.reduce((n, t) => n + t.count, 0)} recall questions, trend-scanned. Question visible — answer out loud, then expand.`,
    icon: RecordVoiceOverOutlined,
    pages: [
      ...manifest.gameDayDocs.map((d) => ({
        title: d.title,
        path: `/game-day/${d.slug}`,
        description:
          d.slug === 'runbook'
            ? 'What to open, and when, in the hour before.'
            : 'STAR stories, with the numbers that make them land.',
        group: 'Before you go in',
      })),
      {
        title: 'Asked in industry',
        path: '/game-day/industry',
        description: `${manifest.gameDayIndustry.questions} recall questions reported from real 2026 loops, ${manifest.gameDayIndustry.companies} companies: filter by company, topic, round and level.`,
        group: 'Recall',
      },
      ...recallInOrder().map((t, i) => ({
        title: `${i + 1}. ${t.title}`,
        path: `/game-day/recall/${t.slug}`,
        description: `${t.count} questions across ${t.bands.length} bands.`,
        group: 'Recall',
      })),
    ],
  },
  {
    id: 'ai-ml',
    title: 'AI / ML',
    path: '/ai-ml',
    description: 'ML, deep learning, classical NLP, RAG, agents, LLM production and evals.',
    icon: PsychologyOutlined,
    pages: [
      ...manifest.mlNotes.map((n) => ({
        title: n.title,
        path: `/ai-ml/machine-learning/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: 'Machine learning',
        subgroup: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
      ...manifest.dlNotes.map((n) => ({
        title: n.title,
        path: `/ai-ml/deep-learning/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: 'Deep learning',
        subgroup: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
      ...manifest.agentNotes.map((n) => ({
        title: n.title,
        path: `/ai-ml/agentic-ai/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: 'Agentic AI',
        subgroup: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
      ...manifest.ragNotes.map((n) => ({
        title: n.title,
        path: `/ai-ml/rag/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: 'RAG',
        subgroup: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
      ...manifest.nlpClassical.map((n) => ({
        title: n.title,
        path: `/ai-ml/nlp-classical/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: 'Classical NLP',
        subgroup: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
      ...manifest.llmProduction.map((n) => ({
        title: n.title,
        path: `/ai-ml/llm-production/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: 'LLM production',
        subgroup: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
      ...manifest.llmEvals.map((n) => ({
        title: n.title,
        path: `/ai-ml/llm-evals/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: 'LLM evals',
        subgroup: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
      ...manifest.promptEngineering.map((n) => ({
        title: n.title,
        path: `/ai-ml/prompt-engineering/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: 'Prompt engineering',
        subgroup: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
    ],
  },
  {
    id: 'ai-coding',
    title: 'AI Coding Patterns',
    path: '/ai-coding',
    description: 'From-scratch AI/ML implementations and hands-on LLM coding rounds.',
    icon: AutoAwesomeOutlined,
    pages: manifest.aiCodingDocs.map((d) => ({
      title: d.title,
      path: `/ai-coding/${d.slug}`,
      description: AI_CODING_SUBTITLES[d.slug] ?? '',
    })),
  },
  {
    id: 'python',
    title: 'Python',
    path: '/python',
    description: 'Language internals, async, packaging and the stdlib.',
    icon: TerminalOutlined,
    pages: [
      ...manifest.pythonDocs.map((d, i) => ({
        title: d.title,
        path: `/python/${d.slug}`,
        description: PYTHON_DOC_SUBTITLES[d.slug] ?? '',
        group: '00 Python questions',
        order: String(i).padStart(2, '0'),
      })),
      ...manifest.python.map((n) => ({
        title: n.title,
        path: `/python/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
    ],
  },
  {
    id: 'java',
    title: 'Java',
    path: '/java',
    description: 'Object model, JVM internals, GC, the memory model, concurrency and collections.',
    icon: CoffeeOutlined,
    pages: [
      ...manifest.javaDocs.map((d, i) => ({
        title: d.title,
        path: `/java/${d.slug}`,
        description: JAVA_DOC_SUBTITLES[d.slug] ?? '',
        group: '00 Java questions & section map',
        order: String(i).padStart(2, '0'),
      })),
      ...manifest.javaNotes.map((n) => ({
        title: n.title,
        path: `/java/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
    ],
  },
  {
    id: 'spring',
    title: 'Spring',
    path: '/spring',
    description: 'Container, proxies, Boot, MVC, security, data, Hibernate and Spring AI.',
    icon: BoltOutlined,
    pages: [
      ...manifest.springDocs.map((d, i) => ({
        title: d.title,
        path: `/spring/${d.slug}`,
        description: SPRING_DOC_SUBTITLES[d.slug] ?? '',
        group: '00 Section map',
        order: String(i).padStart(2, '0'),
      })),
      ...manifest.springNotes.map((n) => ({
        title: n.title,
        path: `/spring/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
    ],
  },
  {
    id: 'fastapi',
    title: 'FastAPI',
    path: '/fastapi',
    description: 'Routing, dependency injection, the async model, middleware, auth, streaming, testing and production.',
    icon: HubOutlined,
    pages: [
      ...manifest.fastapiDocs.map((d, i) => ({
        title: d.title,
        path: `/fastapi/${d.slug}`,
        description: FASTAPI_DOC_SUBTITLES[d.slug] ?? '',
        group: '00 Section map',
        order: String(i).padStart(2, '0'),
      })),
      ...manifest.fastapiNotes.map((n) => ({
        title: n.title,
        path: `/fastapi/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
    ],
  },
  {
    id: 'dbms',
    title: 'DBMS',
    path: '/dbms',
    description: 'Query writing, schema and indexes, transactions and MVCC, performance, replication and sharding, data-system choices.',
    icon: StorageOutlined,
    pages: [
      ...manifest.dbmsDocs.map((d, i) => ({
        title: d.title,
        path: `/dbms/${d.slug}`,
        description: DBMS_DOC_SUBTITLES[d.slug] ?? '',
        group: '00 Section map',
        order: String(i).padStart(2, '0'),
      })),
      ...manifest.dbmsNotes.map((n) => ({
        title: n.title,
        path: `/dbms/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
    ],
  },
  {
    id: 'devops',
    title: 'DevOps',
    path: '/devops',
    description: 'Kubernetes from scheduling to autoscaling, GitOps, platform and LLM inference on Kubernetes; MLOps next.',
    icon: CloudOutlined,
    pages: [
      ...manifest.cloudDocs.map((d, i) => ({
        title: d.title,
        path: `/devops/${d.slug}`,
        description: CLOUD_DOC_SUBTITLES[d.slug] ?? '',
        group: '00 Section map',
        order: String(i).padStart(2, '0'),
      })),
      ...manifest.cloudNotes.map((n) => ({
        title: n.title,
        path: `/devops/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
    ],
  },
  {
    id: 'javascript',
    title: 'JavaScript',
    path: '/javascript',
    description: 'Scope and closures, functions, collections, the event loop and promises, the DOM, the object model, modules, and TypeScript.',
    icon: JavascriptOutlined,
    pages: [
      ...manifest.javascriptDocs.map((d, i) => ({
        title: d.title,
        path: `/javascript/${d.slug}`,
        description: JAVASCRIPT_DOC_SUBTITLES[d.slug] ?? '',
        group: '00 Section map',
        order: String(i).padStart(2, '0'),
      })),
      ...manifest.javascriptNotes.map((n) => ({
        title: n.title,
        path: `/javascript/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
    ],
  },
  {
    id: 'react',
    title: 'React',
    path: '/react',
    description: 'Rendering, hooks, state, Next.js, Server Components, caching, performance and AI UIs.',
    icon: WebOutlined,
    pages: [
      ...manifest.reactDocs.map((d, i) => ({
        title: d.title,
        path: `/react/${d.slug}`,
        description: REACT_DOC_SUBTITLES[d.slug] ?? '',
        group: '00 Section map',
        order: String(i).padStart(2, '0'),
      })),
      ...manifest.reactNotes.map((n) => ({
        title: n.title,
        path: `/react/${n.slug}`,
        description: n.tier === 'MAP' ? 'Concept map, reading order and how the notes connect.' : `${n.tier} · ${n.relevance ?? 'Senior'} level.`,
        group: numbered(n.section, n.sectionTitle),
        order: n.order,
      })),
    ],
  },
  { id: 'communication', title: 'Communication', path: '/communication', description: 'Explaining, pitching and interviewing well.', icon: ForumOutlined, pages: [] },
]

export function findSection(pathname: string) {
  return sections.find((s) => pathname === s.path || pathname.startsWith(`${s.path}/`))
}

/**
 * Groups pages, and splits each group into the pages that sit directly under it and the
 * sub-groups beneath those. One group (Agentic system design) holds ~100 pages across 15
 * sections, which needs the extra level; everything else has no sub-groups and renders flat.
 */
export function navTree(pages: NavPage[]) {
  const groups = new Map<string, { direct: NavPage[]; subgroups: Map<string, NavPage[]> }>()
  for (const p of pages) {
    const key = p.group ?? ''
    const entry = groups.get(key) ?? { direct: [], subgroups: new Map<string, NavPage[]>() }
    if (p.subgroup) entry.subgroups.set(p.subgroup, [...(entry.subgroups.get(p.subgroup) ?? []), p])
    else entry.direct.push(p)
    groups.set(key, entry)
  }
  return [...groups].map(([name, e]) => ({
    name,
    direct: e.direct,
    subgroups: [...e.subgroups].map(([sub, subPages]) => ({ name: sub, pages: subPages })),
    count: e.direct.length + [...e.subgroups.values()].reduce((n, x) => n + x.length, 0),
  }))
}

/* ------------------------------------------------------------------ */
/* Global search index                                                 */
/* ------------------------------------------------------------------ */

export type SearchItem = {
  key: string
  label: string
  secondary: string
  path: string
  group: string
}

export const searchIndex: SearchItem[] = [
  ...sections.flatMap((s) =>
    s.pages.map((p) => ({
      key: `page:${p.path}`,
      label: p.title,
      secondary: p.group ? `${s.title} · ${p.group}` : s.title,
      path: p.path,
      group: 'Pages',
    })),
  ),
  ...manifest.dsa.patterns.map((p) => ({
    key: `pattern:${p.id}`,
    label: `${p.id} · ${p.name}`,
    secondary: `${p.family} · ${p.count} problems`,
    path: `/dsa/cold-recall#${p.id}`,
    group: 'DSA patterns',
  })),
  ...manifest.dsa.problems.map((p) => ({
    key: `problem:${p.id}`,
    label: p.title,
    secondary: `${p.pattern} · ${p.difficulty}`,
    path: `/dsa/cold-recall#${p.id}`,
    group: 'DSA problems',
  })),
  ...manifest.caseStudies.flatMap((s) =>
    s.headings.map((h) => ({
      key: `heading:${s.slug}:${h.id}`,
      label: h.text.replace(/^[^\p{Letter}\p{Number}]+/u, ''),
      secondary: shortTitle(s.title),
      path: `/system-design/case-studies/${s.slug}#${h.id}`,
      group: 'System design sections',
    })),
  ),
  ...manifest.webrtc.map((c) => ({
    key: `webrtc:${c.id}`,
    label: c.title,
    secondary: `WebRTC card ${c.number} · ${c.topic}`,
    path: `/system-design/webrtc#${c.id}`,
    group: 'WebRTC cards',
  })),
  ...manifest.aiSystems.flatMap((d) =>
    d.headings.map((h) => ({
      key: `ai:${d.slug}:${h.id}`,
      label: h.text,
      secondary: 'Agentic system design',
      path: `/system-design/ai-systems/${d.slug}#${h.id}`,
      group: 'AI systems',
    })),
  ),
  ...manifest.agenticDecisions.map((d) => ({
    key: `agentic:${d.slug}`,
    label: d.title,
    secondary: `Agentic design · ${d.sectionTitle} · ${d.tier}`,
    path: `/system-design/agentic-design/${d.slug}`,
    group: 'Agentic decisions',
  })),
  ...manifest.python.map((n) => ({
    key: `py:${n.slug}`,
    label: n.title,
    secondary: `Python · ${n.sectionTitle} · ${n.tier}`,
    path: `/python/${n.slug}`,
    group: 'Python',
  })),
  ...manifest.llmProduction.map((n) => ({
    key: `llm:${n.slug}`,
    label: n.title,
    secondary: `LLM production · ${n.sectionTitle} · ${n.tier}`,
    path: `/ai-ml/llm-production/${n.slug}`,
    group: 'LLM production',
  })),
  ...manifest.agentNotes.map((n) => ({
    key: `agents:${n.slug}`,
    label: n.title,
    secondary: `Agentic AI · ${n.sectionTitle} · ${n.tier}`,
    path: `/ai-ml/agentic-ai/${n.slug}`,
    group: 'Agentic AI',
  })),
  ...manifest.mlNotes.map((n) => ({
    key: `ml:${n.slug}`,
    label: n.title,
    secondary: `Machine learning · ${n.sectionTitle} · ${n.tier}`,
    path: `/ai-ml/machine-learning/${n.slug}`,
    group: 'Machine learning',
  })),
  ...manifest.dlNotes.map((n) => ({
    key: `dl:${n.slug}`,
    label: n.title,
    secondary: `Deep learning · ${n.sectionTitle} · ${n.tier}`,
    path: `/ai-ml/deep-learning/${n.slug}`,
    group: 'Deep learning',
  })),
  ...manifest.ragNotes.map((n) => ({
    key: `rag:${n.slug}`,
    label: n.title,
    secondary: `RAG · ${n.sectionTitle} · ${n.tier}`,
    path: `/ai-ml/rag/${n.slug}`,
    group: 'RAG',
  })),
  ...manifest.llmEvals.map((n) => ({
    key: `evals:${n.slug}`,
    label: n.title,
    secondary: `LLM evals · ${n.sectionTitle} · ${n.tier}`,
    path: `/ai-ml/llm-evals/${n.slug}`,
    group: 'LLM evals',
  })),
  ...manifest.nlpClassical.map((n) => ({
    key: `nlp:${n.slug}`,
    label: n.title,
    secondary: `Classical NLP · ${n.sectionTitle} · ${n.tier}`,
    path: `/ai-ml/nlp-classical/${n.slug}`,
    group: 'Classical NLP',
  })),
  ...manifest.promptEngineering.map((n) => ({
    key: `prompt:${n.slug}`,
    label: n.title,
    secondary: `Prompt engineering · ${n.sectionTitle} · ${n.tier}`,
    path: `/ai-ml/prompt-engineering/${n.slug}`,
    group: 'Prompt engineering',
  })),
  ...manifest.networking.map((n) => ({
    key: `net:${n.slug}`,
    label: n.title,
    secondary: `Networking · ${n.sectionTitle} · ${n.tier}`,
    path: `/system-design/networking/${n.slug}`,
    group: 'Networking',
  })),
  ...manifest.lld.map((n) => ({
    key: `lld:${n.slug}`,
    label: n.title,
    secondary: `Legacy LLD · ${n.sectionTitle} · ${n.tier}`,
    path: `/system-design/lld/${n.slug}`,
    group: 'System Design',
  })),
  ...manifest.projectDocs.flatMap((d) => [
    { key: `project:${d.slug}`, label: d.title, secondary: `Projects · Utkarsh · ${d.group.replace(/^\d+\s+/, '')}`, path: `/projects/utkarsh/${d.slug}`, group: 'Projects' },
    ...d.headings.map((h) => ({
      key: `project:${d.slug}:${h.id}`,
      label: h.text.replace(/^[^\p{Letter}\p{Number}]+/u, ''),
      secondary: d.title,
      path: `/projects/utkarsh/${d.slug}#${h.id}`,
      group: 'Projects',
    })),
  ]),
  ...manifest.pagers.map((n) => ({
    key: `pager:${n.slug}`,
    label: n.title,
    secondary: `Design pager · ${n.sectionTitle} · ${n.tier} · ${n.priority ?? ''}`,
    path: `/system-design/pagers/${n.slug}`,
    group: 'System Design',
  })),
  ...manifest.sdDocs.flatMap((d) => [
    { key: `sd-doc:${d.slug}`, label: d.title, secondary: `System Design · ${d.group.replace(/^\d+\s+/, '')}`, path: `/system-design/docs/${d.slug}`, group: 'System Design' },
    ...d.headings.map((h) => ({
      key: `sd-doc:${d.slug}:${h.id}`,
      label: h.text.replace(/^[^\p{Letter}\p{Number}]+/u, ''),
      secondary: d.title,
      path: `/system-design/docs/${d.slug}#${h.id}`,
      group: 'System Design',
    })),
  ]),
  ...manifest.voice.map((n) => ({
    key: `voice:${n.slug}`,
    label: n.title,
    secondary: `Voice AI · ${n.sectionTitle} · ${n.tier}`,
    path: `/system-design/voice/${n.slug}`,
    group: 'Voice AI',
  })),
  ...manifest.pythonDocs.flatMap((d) => [
    { key: `python-doc:${d.slug}`, label: d.title, secondary: 'Python · Python questions', path: `/python/${d.slug}`, group: 'Python' },
    ...d.headings.map((h) => ({
      key: `python-doc:${d.slug}:${h.id}`,
      label: h.text.replace(/^[^\p{Letter}\p{Number}]+/u, ''),
      secondary: `Python · ${d.title}`,
      path: `/python/${d.slug}#${h.id}`,
      group: 'Python',
    })),
  ]),
  ...manifest.javaDocs.flatMap((d) => [
    { key: `java-doc:${d.slug}`, label: d.title, secondary: 'Java · Java questions', path: `/java/${d.slug}`, group: 'Java' },
    ...d.headings.map((h) => ({
      key: `java-doc:${d.slug}:${h.id}`,
      label: h.text.replace(/^[^\p{Letter}\p{Number}]+/u, ''),
      secondary: `Java · ${d.title}`,
      path: `/java/${d.slug}#${h.id}`,
      group: 'Java',
    })),
  ]),
  ...manifest.aiCodingDocs.flatMap((d) => [
    { key: `ai-coding:${d.slug}`, label: d.title, secondary: 'AI Coding Patterns', path: `/ai-coding/${d.slug}`, group: 'AI Coding' },
    ...d.headings.map((h) => ({
      key: `ai-coding:${d.slug}:${h.id}`,
      label: h.text.replace(/^[^\p{Letter}\p{Number}]+/u, ''),
      secondary: `AI Coding · ${d.title}`,
      path: `/ai-coding/${d.slug}#${h.id}`,
      group: 'AI Coding',
    })),
  ]),
  ...manifest.gameDayDocs.flatMap((d) =>
    d.headings.map((h) => ({
      key: `gameday:${d.slug}:${h.id}`,
      label: h.text.replace(/^[^\p{Letter}\p{Number}]+/u, ''),
      secondary: `Game Day · ${d.title}`,
      path: `/game-day/${d.slug}#${h.id}`,
      group: 'Game Day',
    })),
  ),
  ...manifest.gameDay.map((t) => ({
    key: `gameday:${t.slug}`,
    label: t.title,
    secondary: `Game Day · ${t.count} questions`,
    path: `/game-day/recall/${t.slug}`,
    group: 'Game Day',
  })),
  ...playbookIndex.map((s) => ({
    key: `playbook:${s.id}`,
    label: s.title,
    secondary: 'Thinking playbook',
    path: `/dsa/playbook#${s.id}`,
    group: 'DSA playbook',
  })),
  ...manifest.dsaUtils.map((h) => ({
    key: `utils:${h.lang}:${h.id}`,
    label: h.name,
    secondary: `${UTILS_LABEL[h.lang]} · ${h.section.replace(/^[^\p{Letter}]+/u, '')}`,
    path: `/dsa/${h.lang}-utils#${h.id}`,
    group: 'DSA helpers',
  })),
]
