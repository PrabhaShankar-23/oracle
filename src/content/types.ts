export type Heading = { id: string; text: string; level: number }

export type Difficulty = 'Easy' | 'Medium' | 'Hard'

export type Approach = {
  label: string
  text: string
  complexity: string
  winner: boolean
}

export type Problem = {
  id: string
  title: string
  url: string
  difficulty: Difficulty
  marks: string[]
  lists: string[]
  /** First-pass problem (🟢 L1 in the practice list). */
  l1: boolean
  state: string
  invariant: string
  approaches: Approach[]
  why?: string
  code?: string
  traps: string[]
}

export type Pattern = { id: string; name: string; problems: Problem[] }

/* ---------------- Cold recall: approach walkthroughs with diagrams ---------------- */

export type DiagramTone = 'primary' | 'secondary' | 'success' | 'error' | 'warning'
/** dim = discarded/skipped, match = checked and good, miss = checked and bad, active = in focus. */
export type CellState = 'dim' | 'match' | 'miss' | 'active'
export type DiagramPointer = { at: number; label: string; tone?: DiagramTone }

/** One step of an array walk: a row of cells with pointers above and an optional bracket below. */
export type CellsRow = {
  caption?: string
  cells: (string | number)[]
  pointers?: DiagramPointer[]
  states?: Partial<Record<number, CellState>>
  span?: { from: number; to: number; label: string }
  note?: string
}

/** One frame of a height chart (walls, water, containers). */
export type BarsRow = {
  caption?: string
  heights: number[]
  water?: number[]
  pointers?: DiagramPointer[]
  box?: { from: number; to: number; height: number; label: string }
  levels?: { value: number; from: number; to: number; label: string; tone?: DiagramTone }[]
  dim?: number[]
  note?: string
}

/** One bar on a number line: [from, to]. Bars sharing a lane sit on one line (a room, the merged output). */
export type IntervalBar = { from: number; to: number; label?: string; lane?: number; state?: CellState }

/** Intervals on a number line, one lane each unless `lane` says otherwise; marks are vertical lines (an arrow, "now"). */
export type IntervalsRow = {
  caption?: string
  bars: IntervalBar[]
  marks?: { at: number; label: string; tone?: DiagramTone }[]
  note?: string
}

/**
 * A binary tree in level order (heap indexing: the children of i are 2i + 1 and 2i + 2); null marks a
 * missing node. Up to 4 levels. States and pointers use the same indices.
 */
export type TreeRow = {
  caption?: string
  nodes: (string | number | null)[]
  states?: Partial<Record<number, CellState>>
  pointers?: DiagramPointer[]
  note?: string
}

/** A small 2D board; states are keyed "r,c". */
export type GridRow = {
  caption?: string
  cells: (string | number)[][]
  states?: Partial<Record<string, CellState>>
  note?: string
}

export type Diagram =
  | { kind: 'cells'; rows: CellsRow[] }
  | { kind: 'bars'; rows: BarsRow[] }
  | { kind: 'intervals'; rows: IntervalsRow[] }
  | { kind: 'tree'; rows: TreeRow[] }
  | { kind: 'grid'; rows: GridRow[] }

export type ApproachWalkthrough = {
  name: string
  time: string
  space: string
  best?: boolean
  /** A well-known clever move worth showing in an interview (e.g. Min Stack's 2·x − min encoding). Comes after the best tab. */
  trick?: boolean
  /** What this approach keeps between steps. Plain text, `backticks` for code. The best approach may omit it and fall back to the problem's. */
  state?: string
  /** What stays true after every step of THIS approach — why it is correct. Same format as `state`. */
  invariant?: string
  /** 4–6 short lines: the idea, the moves, why it is correct or where it wastes work. */
  points: string[]
  code: string
  diagrams: Diagram[]
}
export type Family = { id: string; name: string; patterns: Pattern[] }
export type ColdRecall = { title: string; intro: string; families: Family[] }

/** A vault Markdown note rendered to HTML (see ingestAiSystems). */
export type VaultDoc = {
  slug: string
  title: string
  /** Lines of the note's opening blockquote: created/revised, scope, pointers. */
  meta: string[]
  headings: Heading[]
  html: string
}

export type AiSystems = { docs: VaultDoc[] }

export type TagTone = 'primary' | 'success' | 'warning' | 'error'

export type CaseStudySummary = {
  slug: string
  title: string
  summary: string
  tags: { label: string; tone: TagTone }[]
  readingTime: string
}

export type CaseStudy = CaseStudySummary & {
  subtitle: string
  meta: string[]
  headings: Heading[]
  html: string
}

export type CaseStudies = {
  index: { title: string; subtitle: string; meta: string[]; headings: Heading[]; html: string }
  studies: CaseStudy[]
}

export type RevisionCard = {
  id: string
  number: number
  cover: boolean
  topic: string
  title: string
  titleHtml: string
  subtitle: string
  html: string
}

export type WebRtcDeck = { title: string; cards: RevisionCard[] }

export type UtilsLang = 'python' | 'java'

export type UtilsHelper = {
  /** Anchor id, e.g. `s2-is_palindrome`. Missing on header-less snippets (imports, constants, tests). */
  id?: string
  name?: string
  /** Source tag: `def`, `class`, `static`, `field`, … */
  kind?: string
  doc?: string
  code: string
}

export type UtilsSection = {
  id: string
  title: string
  lede?: string
  sheet: { label: string; code: string }[]
  helpers: UtilsHelper[]
}

export type UtilsToolkit = {
  lang: UtilsLang
  title: string
  subtitle: string
  meta: string
  stats: { value: string; label: string }[]
  sections: UtilsSection[]
}

/** The vault's practice list (00-dsa-problem-solving-index.md): every problem in solve order. */
export type PracticeProblem = {
  /** Number in the note, 1…n — also the key for the solved ticks. */
  n: number
  title: string
  url: string
  difficulty: Difficulty
  /** First-pass problem (🟢 L1). */
  l1: boolean
  marks: string[]
  /** Cold recall card id, when the card exists. */
  recallId?: string
}

export type PracticeGroup = {
  id: string
  /** Pattern code (P01…); absent for the extra tracks. */
  code?: string
  name: string
  /** Cold recall pattern id (P01… or X1…). */
  recallId?: string
  problems: PracticeProblem[]
}

export type PracticeFamily = { id: string; name: string; note?: string; groups: PracticeGroup[] }

export type PracticeList = {
  title: string
  intro: string
  families: PracticeFamily[]
  guide: { id: string; title: string; html: string }[]
}

export type Manifest = {
  dsaPractice: { total: number; l1: number }
  dsa: {
    patterns: { id: string; name: string; family: string; count: number }[]
    problems: { id: string; title: string; pattern: string; difficulty: Difficulty }[]
  }
  caseStudies: (CaseStudySummary & { subtitle: string; meta: string[]; headings: Heading[] })[]
  webrtc: { id: string; number: number; title: string; topic: string }[]
  aiSystems: Omit<VaultDoc, 'html'>[]
  dsaUtils: { lang: UtilsLang; id: string; name: string; section: string }[]
  gameDay: {
    slug: string
    number: number
    icon: string
    title: string
    count: number
    bands: { id: string; letter: string | null; name: string; count: number }[]
  }[]
  /** Totals for the 🏢 asked-in-industry page; the rows are in `game-day-industry.json`. */
  gameDayIndustry: GameDayIndustryTotals
  gameDayDocs: (Omit<GameDayDoc, 'html'> & { headings: Heading[] })[]
  aiCodingDocs: (Omit<AiCodingDoc, 'html'> & { headings: Heading[] })[]
  pythonDocs: (Omit<AiCodingDoc, 'html'> & { headings: Heading[] })[]
  javaDocs: (Omit<AiCodingDoc, 'html'> & { headings: Heading[] })[]
  springDocs: (Omit<AiCodingDoc, 'html'> & { headings: Heading[] })[]
  fastapiDocs: (Omit<AiCodingDoc, 'html'> & { headings: Heading[] })[]
  dbmsDocs: (Omit<AiCodingDoc, 'html'> & { headings: Heading[] })[]
  cloudDocs: (Omit<AiCodingDoc, 'html'> & { headings: Heading[] })[]
  javascriptDocs: (Omit<AiCodingDoc, 'html'> & { headings: Heading[] })[]
  reactDocs: (Omit<AiCodingDoc, 'html'> & { headings: Heading[] })[]
  lld: NoteSummary[]
  /** Design pagers past `draft` (restructure v1, Dec 2026); `section` is `04-hld-06-reliability`. */
  pagers: (NoteSummary & { priority?: string; status?: string })[]
  sdDocs: (Omit<SdDoc, 'html'> & { headings: Heading[] })[]
  /** Project write-ups (vault 16-projects): same shape as the System Design articles. */
  projectDocs: (Omit<SdDoc, 'html'> & { headings: Heading[] })[]
  agenticDecisions: NoteSummary[]
  networking: NoteSummary[]
  voice: (NoteSummary & { category?: string })[]
  python: NoteSummary[]
  promptEngineering: NoteSummary[]
  llmProduction: NoteSummary[]
  llmEvals: NoteSummary[]
  /** Agentic AI concept notes (vault 05-AI-ML/03-Agentic-AI); `agenticDecisions` are the design decisions. */
  agentNotes: NoteSummary[]
  ragNotes: NoteSummary[]
  mlNotes: NoteSummary[]
  dlNotes: NoteSummary[]
  nlpClassical: NoteSummary[]
  javaNotes: NoteSummary[]
  springNotes: NoteSummary[]
  fastapiNotes: NoteSummary[]
  dbmsNotes: NoteSummary[]
  cloudNotes: NoteSummary[]
  javascriptNotes: NoteSummary[]
  reactNotes: NoteSummary[]
}

/** The row a note contributes to the manifest: enough for nav, search and the page header. */
export type NoteSummary = {
  slug: string
  /** The vault's number for this note (`023`, `032a`), shown before the title in the sidebar. */
  order?: string
  title: string
  tier: DecisionTier
  relevance?: string
  section: string
  sectionTitle: string
}

/* ---------------- DSA thinking playbook (hand-written, not from the vault) ---------------- */

export type PlaybookTone = 'primary' | 'secondary' | 'tertiary' | 'success' | 'warning' | 'error'

/** Rendering blocks for the playbook. Each section is a short stack of these. */
export type PlaybookBlock =
  /** A left-to-right pipeline (wraps to a column on compact). */
  | { kind: 'flow'; title?: string; steps: string[]; note?: string }
  /** Things to say out loud / tick off before coding. */
  | { kind: 'checklist'; title?: string; items: string[]; note?: string }
  /** `mono` lists the column indexes rendered in the monospace face. */
  | { kind: 'table'; title?: string; columns: string[]; rows: string[][]; mono?: number[]; note?: string }
  | { kind: 'cards'; title?: string; items: { title: string; text: string; code?: string; lang?: string }[] }
  | { kind: 'bullets'; title?: string; items: string[] }
  | { kind: 'compare'; title?: string; columns: { title: string; tone: PlaybookTone; items: string[] }[] }
  | { kind: 'code'; title?: string; lang: string; code: string; note?: string }
  | { kind: 'callout'; tone: PlaybookTone; title?: string; text: string }

export type PlaybookSection = {
  id: string
  title: string
  lede?: string
  /** Optional "go and drill this" pointer to another page. */
  link?: { label: string; to: string }
  blocks: PlaybookBlock[]
}

export type Playbook = {
  title: string
  subtitle: string
  intro: string[]
  sections: PlaybookSection[]
}

/* ---------------- Game Day recall (02-Game-Day) ---------------- */

/** ⭐ decides the round · 🔥 trending · 📍 actually asked (you) · 🏢 reported asked in a real loop */
export type GameDayMark = 'decides' | 'trending' | 'asked' | 'industry'

/** One `**🏢 Asked at:**` line: who asked it, in which round, at what level, and its question-bank row. */
export type GameDayAskedAt = {
  companies: { company: string; role: string }[]
  round?: string
  level?: string
  bank?: string
}

/** A link to a vault note. `to` is set only once that note is published on the site. */
export type GameDayLink = { label: string; target: string; to?: string }

/** A phrasing drill folded in beside a recall question — the scripted version of the answer. */
export type GameDayDrill = {
  prompt?: string
  badge?: string
  hint?: string
  points: string[]
  oneLiner?: string
  followUp?: string
  links: GameDayLink[]
}

export type GameDayQuestion = {
  id: string
  number: number
  /** `0a`, `0b`: the letter after the number (20-UTKARSH-ARCHITECTURE). */
  suffix?: string
  text: string
  marks: GameDayMark[]
  /** Present on 🏢 questions from the question bank; a 🏢 from an older scan has none. */
  askedAt?: GameDayAskedAt[]
  badge?: string
  /** Keyword bullets as HTML — deliberately not prose. */
  points: string[]
  flow?: string
  trap?: string
  /** External practice links as HTML (`🧪 Run it on LeetCode`), e.g. a free LeetCode problem for a write-the-query entry. */
  practice?: string
  oneLiner?: string
  links: GameDayLink[]
  drill?: GameDayDrill
  /** Code and options that are part of the question itself (snippet questions), as HTML. */
  prompt?: string
  /** Set when the vault has a model answer for this question; the full text is in `model-answers-<slug>.json`. */
  modelAnswer?: { type: GameDayAnswerType; spine: string[] }
}

export type GameDayAnswerType =
  | 'diagnose' | 'design' | 'trade-off' | 'concept' | 'story'
  | 'mechanism' | 'debug' | 'predict' // Python and AI-systems editions
  | 'threat' // AI-systems edition
  | 'defend' // real-time & voice pack: defending a decision in your own system
  | 'query' // databases pack: write the query

/** What a follow-up is for: drill deeper, tempt a shortcut, break an assumption, or go senior. */
export type GameDayFollowUpTag = 'probe' | 'trap' | 'edge' | 'senior'

/** A full model answer (vault `02-Game-Day/model-answers/`). All `html` fields are trusted vault HTML. */
export type GameDayModelAnswer = {
  type: GameDayAnswerType
  spine: string[]
  testing: string
  trap: string
  speakTime?: string
  /** Present when the answer has `<fill>` slots the reader must complete. */
  warning?: string
  spoken: string
  stages: { number: number; name: string; claim: string; html: string }[]
  followUps: { number: number; question: string; tag: GameDayFollowUpTag; html: string }[]
  dontSay: string[]
  links: GameDayLink[]
}

/** `model-answers-<topic>.json`: keyed by question id. */
export type GameDayModelAnswers = Record<string, GameDayModelAnswer>

/* ---------------- Vault charts (```chart fences, validated in the ingest) ---------------- */

/** Semantic colour roles; the theme maps them to palette colours per mode. */
export type ChartTone = 'primary' | 'warn' | 'bad' | 'ok' | 'muted' | 'accent'

export type ChartAxis = { label?: string; domain?: [number, number]; unit?: string; scale?: 'linear' | 'log' }

export type ChartSeries = {
  name: string
  points: [number, number][]
  tone?: ChartTone
  dashed?: boolean
  /** Where the direct label sits: an x value on the line (default: the last point). */
  labelAt?: number
}

export type ChartAnnotation =
  /** Shade between two series, optionally only over [from, to]. */
  | { kind: 'band'; between: [string, string]; from?: number; to?: number; label?: string; tone?: ChartTone }
  | { kind: 'vline'; x: number; label?: string; tone?: ChartTone }
  | { kind: 'hline'; y: number; label?: string; tone?: ChartTone }
  /** A bracket measuring the vertical distance between two series at x. */
  | { kind: 'gap'; x: number; between: [string, string]; label?: string; tone?: ChartTone }
  | { kind: 'point'; x: number; y: number; label?: string; tone?: ChartTone }
  /** Shade a vertical strip [from, to] across the whole plot. */
  | { kind: 'region'; from: number; to: number; label?: string; tone?: ChartTone }

export type ChartSpec = {
  type: 'line' | 'bar'
  title?: string
  caption?: string
  x?: ChartAxis
  y?: ChartAxis
  series?: ChartSeries[]
  bars?: { label: string; value: number; tone?: ChartTone }[]
  annotations?: ChartAnnotation[]
  height?: number
}

/** `A`–`F` for the six standard bands, `G` for later additions (🏢 asked in industry); `null` for appendix and topic sections. */
export type GameDayBand = {
  id: string
  letter: string | null
  name: string
  questions: GameDayQuestion[]
}

export type GameDayTopic = {
  slug: string
  number: number
  icon: string
  title: string
  meta: string[]
  bands: GameDayBand[]
}

/** The runbook and the story bank — prose, rendered as articles rather than Q&A. */
export type GameDayDoc = VaultDoc & { icon: string }

export type GameDayDocs = { docs: GameDayDoc[] }

/** `06-AI Assisted Coding`: the from-scratch checklist and its practice set. */
export type AiCodingDoc = VaultDoc & { icon: string }

export type AiCodingDocs = { docs: AiCodingDoc[] }
/** A stand-alone System Design article (pattern catalogue, HLD reference, distributed-systems patterns). */
export type SdDoc = VaultDoc & { description: string; group: string; subgroup?: string }

export type SdDocs = { docs: SdDoc[] }

/** Python drill pages that aren't topic notes (the snippet bank). Same shape as the AI coding docs. */
export type PythonDocs = { docs: AiCodingDoc[] }

export type GameDayIndustryTotals = { questions: number; asks: number; companies: number; bankRows: number }

/** `game-day-industry.json`: every 🏢 question across the recall files. */
export type GameDayIndustry = {
  totals: GameDayIndustryTotals
  /** Sorted by asks, most first. `questions` counts distinct questions. */
  companies: { company: string; asks: number; questions: number }[]
  questions: {
    id: string
    topic: string
    topicTitle: string
    number: number
    suffix?: string
    text: string
    band: string
    marks: GameDayMark[]
    askedAt: GameDayAskedAt[]
    /** Company entries over all its Asked-at lines. */
    asks: number
  }[]
}

export type GameDaySearchEntry = {
  id: string
  text: string
  topic: string
  topicTitle: string
  band: string
}

/* ---------------- Agentic design decisions (06-ai-systems/agentic-design) ---------------- */

/** `MAP` is a chapter's concept-map page, not a depth tier. */
export type DecisionTier = 'CORE' | 'SUPPORTING' | 'BREADTH' | 'MAP'

/** One decision note: a fork an architect resolves out loud, rendered from vault Markdown. */
export type AgenticDecision = {
  slug: string
  number: number
  title: string
  category?: string
  relevance?: string
  tier: DecisionTier
  created?: string
  section: string
  sectionTitle: string
  headings: Heading[]
  html: string
}

export type AgenticSection = {
  id: string
  title: string
  notes: AgenticDecision[]
}

/* ---------------- Networking (01-Networking) ---------------- */

/** One networking concept note. Same shape as an agentic decision — one series, two folders. */
export type NetworkingNote = AgenticDecision

export type NetworkingChapter = {
  id: string
  title: string
  notes: NetworkingNote[]
}

/* ---------------- Voice AI (08-voice-system) ---------------- */

/** One voice-system note: the same series shape as networking. */
export type VoiceChapter = {
  id: string
  title: string
  notes: AgenticDecision[]
}

/** One Python concept note — same series shape, from `07-python`. */
export type PythonNote = AgenticDecision

export type PythonChapter = {
  id: string
  title: string
  notes: PythonNote[]
}

/** One prompt-engineering note: the same series shape, from `05-AI-ML/08-Prompt-engineering`. */
export type PromptChapter = {
  id: string
  title: string
  notes: AgenticDecision[]
}

/** One Java or Spring chapter: the same series shape, from `08-java` or `09-spring`. */
export type JvmChapter = {
  id: string
  title: string
  notes: AgenticDecision[]
}

/** One LLM-production note: the same series shape, from `05-AI-ML/05-LLM-Production`. */
export type LlmChapter = {
  id: string
  title: string
  notes: AgenticDecision[]
}
