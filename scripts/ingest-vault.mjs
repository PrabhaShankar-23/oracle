// Pulls pages from the Builder's Handbook vault into src/content/generated/*.json.
// Run: npm run ingest            (uses the default vault path below)
//      VAULT_DIR=/path npm run ingest
import * as cheerio from 'cheerio'
import { marked } from 'marked'
import { parse as parseYaml } from 'yaml'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'

const VAULT =
  process.env.VAULT_DIR ??
  path.join(homedir(), 'Builders-Handbook')
const OUT = path.resolve(import.meta.dirname, '../src/content/generated')

const CASE_STUDIES_DIR = '01-System Design/07-case-studies/html'
const AI_SYSTEMS_DIR = '01-System Design/06-ai-systems'
const GAME_DAY_DIR = '02-Game-Day'
const CASE_STUDY_ROUTE = '/system-design/case-studies'

const load = async (rel) => cheerio.load(await readFile(path.join(VAULT, rel), 'utf8'))
const text = (el) => el.text().replace(/\s+/g, ' ').trim()
const inner = (el) => (el.html() ?? '').trim()

function slugify(s) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{Letter}\p{Number}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

/*
 * Emoji → Material icons. The vault marks its sections and callouts with emoji (⚡ TL;DR, 🎯 Recall,
 * ⚠️ Break it …). On the site those are drawn as Material icons instead: every HTML string in the
 * generated JSON gets its mapped emoji replaced by an inline SVG whose path comes from
 * @mui/icons-material, so the icons take the text colour and need no runtime code. Diagram sources,
 * code and chart specs are left alone; an emoji with no mapping stays as it is. Plain-text fields
 * (titles, nav labels) are not HTML and are not touched.
 */
const EMOJI_ICONS = {
  '⚡': 'BoltOutlined', '🎯': 'TrackChangesOutlined', '💡': 'LightbulbOutlined', '⚙': 'SettingsOutlined',
  '🧬': 'TimelineOutlined', '💻': 'CodeOutlined', '📏': 'StraightenOutlined', '🩺': 'MonitorHeartOutlined',
  '🗣': 'RecordVoiceOverOutlined', '⚖': 'BalanceOutlined', '🔢': 'NumbersOutlined', '🚫': 'BlockOutlined',
  '🕸': 'HubOutlined', '📚': 'MenuBookOutlined', '🗺': 'MapOutlined', '🏠': 'HomeOutlined',
  '🌳': 'AccountTreeOutlined', '📋': 'ListAltOutlined', '🛰': 'SatelliteAltOutlined', '📍': 'PlaceOutlined',
  '🧭': 'ExploreOutlined', '⚠': 'WarningAmberOutlined', '❌': 'CloseOutlined', '✅': 'CheckCircleOutlined',
  '🔀': 'ShuffleOutlined', '⏳': 'HourglassEmptyOutlined', '🪞': 'FlipOutlined', '✏': 'EditOutlined',
  '🔗': 'LinkOutlined', '🎤': 'MicNoneOutlined', '🪜': 'StairsOutlined', '🔁': 'ReplayOutlined',
  '🪤': 'ReportProblemOutlined', '⭐': 'StarRounded', '🔥': 'LocalFireDepartmentOutlined', '📝': 'EditNoteOutlined',
  '🧱': 'FoundationOutlined', '📘': 'DescriptionOutlined', '📄': 'ArticleOutlined', '🔬': 'ScienceOutlined',
  '📖': 'AutoStoriesOutlined', '🖼': 'ImageOutlined', '🧪': 'ScienceOutlined', '🛡': 'ShieldOutlined',
  '🏗': 'ConstructionOutlined', '📣': 'CampaignOutlined', '🔑': 'KeyOutlined', '🏭': 'FactoryOutlined',
  '🧠': 'PsychologyOutlined', '🔧': 'BuildOutlined', '🧩': 'ExtensionOutlined', '👥': 'GroupsOutlined',
  '📦': 'Inventory2Outlined', '🚀': 'RocketLaunchOutlined', '🔍': 'SearchOutlined', '🔎': 'SearchOutlined',
  '⏱': 'TimerOutlined', '🧮': 'CalculateOutlined', '📉': 'TrendingDownOutlined', '📈': 'TrendingUpOutlined',
  '🔌': 'PowerOutlined', '🙋': 'PanToolOutlined', '✂': 'ContentCutOutlined', '📌': 'PushPinOutlined',
  '🤔': 'HelpOutlineOutlined', '❓': 'HelpOutlineOutlined', '🌍': 'PublicOutlined', '🗂': 'FolderOutlined',
  '🧰': 'HandymanOutlined', '🛑': 'DangerousOutlined', '🎚': 'TuneOutlined', '♻': 'RecyclingOutlined',
  '📎': 'AttachFileOutlined', '📊': 'BarChartOutlined', '📐': 'SquareFootOutlined', '🛠': 'HandymanOutlined',
  '📅': 'EventOutlined', '🏷': 'LabelOutlined', '🎛': 'TuneOutlined', '🔒': 'LockOutlined', '🏛': 'AccountBalanceOutlined',
}
const iconSvgCache = new Map()
function iconSvg(name) {
  if (iconSvgCache.has(name)) return iconSvgCache.get(name)
  let svg = null
  try {
    const src = readFileSync(path.join(process.cwd(), 'node_modules/@mui/icons-material', `${name}.js`), 'utf8')
    const paths = [...src.matchAll(/"path",\s*\{[^}]*?d:\s*"([^"]+)"/g)].map((m) => `<path d="${m[1]}"/>`)
    const circles = [...src.matchAll(/"circle",\s*\{\s*cx:\s*"([\d.]+)",\s*cy:\s*"([\d.]+)",\s*r:\s*"([\d.]+)"/g)].map(
      (m) => `<circle cx="${m[1]}" cy="${m[2]}" r="${m[3]}"/>`,
    )
    if (paths.length + circles.length) {
      svg = `<svg class="md-icon" viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="currentColor" aria-hidden="true" style="vertical-align:-0.2em;flex-shrink:0">${paths.join('')}${circles.join('')}</svg>`
    }
  } catch {
    /* icon not in this version of the package: keep the emoji */
  }
  iconSvgCache.set(name, svg)
  return svg
}
const EMOJI_RE = new RegExp(`(${Object.keys(EMOJI_ICONS).join('|')})\uFE0F?`, 'gu')
const ICON_SKIP = new Set(['pre', 'code', 'svg', 'script', 'style', 'title'])

function iconiseHtml(html) {
  const hasEmoji = EMOJI_RE.test(html)
  EMOJI_RE.lastIndex = 0
  if (!hasEmoji && !html.includes('─▶') && !html.includes('→')) return html
  const $ = cheerio.load(html, null, false)
  promoteFlowChains($)
  const walk = (node) => {
    for (const child of [...(node.children ?? [])]) {
      if (child.type === 'text') {
        const before = child.data
        const after = before.replace(EMOJI_RE, (m, e) => iconSvg(EMOJI_ICONS[e]) ?? m)
        // text nodes are escaped on output, so swap the node for parsed HTML
        if (after !== before) $(child).replaceWith(after.replace(/&(?!#?\w+;)/g, '&amp;').replace(/<(?!svg|\/svg|path|circle)/g, '&lt;'))
      } else if (child.type === 'tag' && !ICON_SKIP.has(child.name) && !$(child).hasClass('mermaid') && !$(child).hasClass('vault-chart')) {
        walk(child)
      }
    }
  }
  walk($.root()[0])
  return $.html()
}

/*
 * Flow chains. The vault writes short "how it happens" sequences as one line of text:
 *   **🧭 Flow:** request ─▶ validate ─label─▶ run ─▶ result        (or a labelled line using →)
 * The site draws each as a horizontal row of step chips joined by arrows, so a sequence reads as a small
 * diagram instead of a sentence. A paragraph can hold several chains separated by line breaks.
 */
const CHAIN_SPLIT = /\s*─([^─▶<]{1,24})─▶\s*|\s*─▶\s*/
function chainHtml(segment) {
  const labelled = /^\s*(<strong>[^<]{1,40}:<\/strong>)\s*/.exec(segment)
  // a design pager's `Scope:` line names its sibling owners with arrows; it is prose, not a sequence
  if (labelled && /<strong>Scope:<\/strong>/.test(labelled[1])) return null
  // two arrows make a chain on their own; a labelled line ("**Fix:** a ─▶ b") is one with a single arrow
  const bars = (segment.match(/─▶/g) ?? []).length
  const usesBar = bars >= 2 || (bars === 1 && Boolean(labelled))
  const usesArrow = !usesBar && labelled && (segment.match(/\s→\s/g) ?? []).length >= 3
  if (!usesBar && !usesArrow) return null
  let rest = labelled ? segment.slice(labelled[0].length) : segment
  let tail = ''
  // a trailing "· offline" / "· every step" suffix is a note on the chain, not a step
  const suffix = /\s+·\s+([^·<]{1,30})\s*$/.exec(rest)
  if (suffix) {
    tail = `<span class="flow-note">${suffix[1]}</span>`
    rest = rest.slice(0, suffix.index)
  }
  const parts = usesBar ? rest.split(CHAIN_SPLIT) : rest.split(/\s+→\s+/).flatMap((x, i) => (i ? [undefined, x] : [x]))
  let out = labelled ? `<span class="flow-label">${labelled[1]}</span>` : ''
  for (let i = 0; i < parts.length; i += 2) {
    const step = (parts[i] ?? '').trim()
    if (!step) continue
    if (i > 0) out += parts[i - 1] ? `<span class="flow-arrow" data-label="${parts[i - 1].trim()}"></span>` : '<span class="flow-arrow"></span>'
    out += `<span class="flow-step">${step}</span>`
  }
  return `<div class="flow-chain">${out}${tail}</div>`
}
function promoteFlowChains($) {
  $('p').each((_, node) => {
    const p = $(node)
    if (p.parents('pre, code, .mermaid, figure').length) return
    const html = p.html() ?? ''
    if (!html.includes('─▶') && !/→/.test(html)) return
    const segments = html.split(/\\?\s*<br\s*\/?>\s*/)
    const drawn = segments.map((seg) => chainHtml(seg))
    if (!drawn.some(Boolean)) return
    p.replaceWith(segments.map((seg, i) => drawn[i] ?? (seg.trim() ? `<p>${seg}</p>` : '')).join(''))
  })
}

/** Apply `iconiseHtml` to every HTML string in a generated JSON value. */
function iconiseDeep(value) {
  if (typeof value === 'string') return /<[a-z][^>]*>/i.test(value) ? iconiseHtml(value) : value
  if (Array.isArray(value)) return value.map(iconiseDeep)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, iconiseDeep(v)]))
  return value
}

/*
 * draw.io pictures. Notes embed them as `![…](../../diagrams/<pillar>/<section>/<slug>.svg)`. They go inline, whatever
 * kind of page the note becomes, because their light-dark() colours can then follow the site's theme button; inside an
 * <img> they would follow the operating system. Done last, on the finished HTML, so no other pass touches their labels.
 */
const DRAWIO_IMG = /(<p>\s*)?<img\b([^>]*?\bsrc="(?:\.{1,2}\/)*diagrams\/([^"]+\.svg)"[^>]*)>(\s*<\/p>)?/g
const drawioCache = new Map()
function drawioSvg(rel) {
  if (!drawioCache.has(rel)) {
    const svg = readFileSync(path.join(VAULT, 'diagrams', rel), 'utf8').replace(/^[\s\S]*?(?=<svg)/, '').trim()
    const width = Number(/viewBox="[\d.-]+ [\d.-]+ ([\d.]+)/.exec(svg)?.[1] ?? 0)
    // Below ~0.78 of its drawn size the text is too small to read: the figure scrolls sideways instead.
    const open = `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="%ALT%" width="${Math.round(width)}" style="min-width:${Math.round(width * 0.78)}px" ${/viewBox="[^"]*"/.exec(svg)[0]}>`
    const slim = svg
      .replace(/^<svg[^>]*>/, open)
      .replace(/(<\/foreignObject>)<(?:text|image)\b[\s\S]*?(?:<\/text>|\/>)<\/switch>/g, '$1</switch>') // the no-HTML fallback
      .replace(/<switch><g requiredFeatures=[^>]*\/><a [\s\S]*?<\/a><\/switch>(?=<\/svg>$)/, '') // its "Text is not SVG" notice
      .replace(/ (?:data-cell-id|pointer-events|requiredFeatures)="[^"]*"/g, '')
      .replace(/ xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/g, '')
      .replace(/pointer-events: all; /g, '')
      .replace(/<defs\/>/g, '')
      // The HTML parser doesn't know self-closing tags outside SVG shapes; draw.io writes <br /> and <g/>.
      .replace(/<g\/>/g, '')
    drawioCache.set(rel, slim)
  }
  return drawioCache.get(rel)
}
function inlineDrawio(value) {
  if (typeof value === 'string') {
    if (!value.includes('diagrams/')) return value
    return value.replace(DRAWIO_IMG, (_, open = '', attrs, rel, close = '') => {
      const alt = /\balt="([^"]*)"/.exec(attrs)?.[1] ?? ''
      const fig = `<figure class="drawio-fig">${drawioSvg(decodeURIComponent(rel)).replace('%ALT%', () => alt)}</figure>`
      return open && close ? fig : `${open}${fig}${close}`
    })
  }
  if (Array.isArray(value)) return value.map(inlineDrawio)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, inlineDrawio(v)]))
  return value
}

async function write(name, data) {
  await writeFile(path.join(OUT, name), JSON.stringify(inlineDrawio(iconiseDeep(data)), null, 2) + '\n')
  console.log(`  wrote ${name}`)
}

/* ---------------- DSA cold recall ---------------- */

const LIST_MARKS = {
  '★': 'both',
  '◆': 'neetcode150',
  '▲': 'lc150',
  '＋': 'canonical',
  '🔒': 'premium',
}
const DIFFICULTY = { E: 'Easy', M: 'Medium', H: 'Hard' }

async function ingestColdRecall() {
  const $ = await load('04-DSA-V2/00-index/03-dsa-cold-recall.html')
  const families = []

  $('.wrap > .sec, .wrap > details').each((_, node) => {
    const el = $(node)
    if (el.hasClass('sec')) {
      const name = text(el)
      families.push({ id: name.split(' ')[0], name, patterns: [] })
      return
    }

    const patternId = el.attr('id')
    const pattern = {
      id: patternId,
      name: text(el.find('summary .pname')),
      problems: [],
    }

    el.find('.card').each((_, cardNode) => {
      const card = $(cardNode)
      const link = card.find('.hd a').first()
      const title = text(link)
      const marks = text(card.find('.hd .tag')).split(/\s+/).filter(Boolean)
      const rows = Object.fromEntries(
        card
          .find('.row')
          .toArray()
          .map((r) => [text($(r).find('.k')).toLowerCase(), inner($(r).find('.v'))]),
      )

      pattern.problems.push({
        id: `${patternId}-${slugify(title)}`,
        title,
        url: link.attr('href'),
        difficulty: DIFFICULTY[card.find('.hd .d').attr('class').split(' ')[1]],
        marks,
        lists: marks.map((m) => LIST_MARKS[m]).filter(Boolean),
        state: rows.state,
        invariant: rows.invariant,
        approaches: card
          .find('.appr .a')
          .toArray()
          .map((a) => ({
            label: text($(a).find('.n')),
            text: inner($(a).find('span').eq(1)),
            complexity: text($(a).find('.cx')),
            winner: $(a).hasClass('win'),
          })),
        why: inner(card.find('.why')) || undefined,
        // Cards with a walkthrough block keep the best approach's code in its panel.
        code: card.children('pre').text() || card.find('.walk-best pre').text() || undefined,
        traps: card
          .find('.note')
          .toArray()
          .map((n) => {
            $(n).find('b').first().remove()
            return inner($(n)).replace(/^\s*·\s*/, '')
          }),
      })
    })

    families.at(-1).patterns.push(pattern)
  })

  const head = $('.head p').first()
  const data = { title: 'DSA Cold Recall', intro: inner(head), families }
  await write('dsa-cold-recall.json', data)
  return data
}

/* ---------------- DSA practice list ---------------- */

const PRACTICE_FILE = '04-DSA-V2/00-index/00-dsa-problem-solving-index.md'
/** Prose sections of the note worth publishing; the rest is vault bookkeeping (night log, authoring rules). */
const PRACTICE_GUIDE = ['How to work this list', 'AI-loop practical round']
const stripEmoji = (s) => s.replace(/^[^\p{Letter}\p{Number}]+/u, '').trim()
const normUrl = (u) => u.replace(/\/+$/, '')

async function ingestPractice(recall) {
  const md = await readFile(path.join(VAULT, PRACTICE_FILE), 'utf8')
  const lines = md.split('\n')

  // Same LeetCode problem → its cold recall card, preferring the card under the same pattern.
  const cards = new Map()
  for (const f of recall.families)
    for (const p of f.patterns)
      for (const q of p.problems) {
        const key = normUrl(q.url)
        cards.set(key, [...(cards.get(key) ?? []), { id: q.id, pattern: p.id }])
      }
  const cardFor = (url, pattern) => {
    const hits = cards.get(normUrl(url)) ?? []
    return hits.find((h) => h.pattern === pattern) ?? hits[0]
  }

  const families = []
  const sections = new Map()
  let current = null // prose section being collected
  let inList = true
  for (const line of lines) {
    const h2 = /^## (.+)$/.exec(line)
    if (h2) {
      const title = stripEmoji(h2[1])
      const family = /^([A-Z]) · (.+)$/.exec(title)
      current = null
      if (inList && family) {
        families.push({ id: family[1], name: `${family[1]} — ${family[2]}`, groups: [] })
      } else if (inList && /^Extra tracks/.test(title)) {
        families.push({ id: 'extra', name: title.replace(/ — /, ' · '), groups: [] })
      } else {
        inList = false
        const known = PRACTICE_GUIDE.find((g) => title.startsWith(g))
        if (known) sections.set(known, (current = []))
      }
      continue
    }
    if (current) {
      current.push(line)
      continue
    }
    if (!inList) continue

    const family = families.at(-1)
    if (!family) continue
    const h3 = /^### (.+)$/.exec(line)
    if (h3) {
      const pattern = /^(P\d+) — (.+?) · \[note\]/.exec(h3[1])
      family.groups.push(
        pattern
          ? { id: pattern[1], code: pattern[1], name: pattern[2], recallId: pattern[1], problems: [] }
          : { id: `x-${slugify(h3[1])}`, name: h3[1].trim(), problems: [] },
      )
      continue
    }
    const note = /^\*([^*].*)\*$/.exec(line.trim())
    if (note && family.groups.length === 0) family.note = note[1]

    const row = /^(\d+)\. \[[ x]\] (🟢 \*\*L1\*\* · )?\[([^\]]+)\]\(([^)]+)\) · (Easy|Medium|Hard)(.*)$/.exec(line)
    if (!row) continue
    const group = family.groups.at(-1)
    const card = cardFor(row[4], group.code)
    // Extra-track groups take the cold recall pattern (X1…) their problems sit under.
    if (!group.recallId && card) group.recallId = card.pattern
    group.problems.push({
      n: Number(row[1]),
      title: row[3],
      url: row[4],
      difficulty: row[5],
      l1: Boolean(row[2]),
      marks: row[6].split('·').map((m) => m.trim()).filter(Boolean),
      recallId: card?.id,
    })
  }

  const guide = PRACTICE_GUIDE.filter((t) => sections.has(t)).map((title) => {
    const body = sections
      .get(title)
      .join('\n')
      .replace(/^\s*---\s*$/gm, '')
      .replace(/^(\s*)- \[[ x]\] /gm, '$1- ')
    const $ = cheerio.load(marked.parse(body, { gfm: true, mangle: false, headerIds: false }))
    const root = $('body')
    // Pattern-note links point into the vault; the site's copy of each pattern is its cold recall section.
    root.find('a[href$=".md"]').each((_, node) => {
      const a = $(node)
      const id = /(P\d+)-[\w-]+\.md$/.exec(a.attr('href') ?? '')?.[1]
      if (id) a.attr('href', `/dsa/cold-recall#${id}`)
    })
    rewriteLinks($, root)
    return { id: slugify(title), title, html: inner(root) }
  })

  const intro = /^> (.+)$/m.exec(md)?.[1] ?? ''
  const data = {
    title: 'Practice list',
    intro: marked.parseInline(intro.replace(/ in this repo/, '')),
    families,
    guide,
  }
  const problems = families.flatMap((f) => f.groups.flatMap((g) => g.problems))
  console.log(`  parsed practice list (${problems.length} problems, ${problems.filter((p) => p.l1).length} L1)`)
  await write('dsa-practice.json', data)

  // The practice list owns the 🟢 L1 flag; copy it onto every cold recall card for the same LeetCode problem.
  const l1Urls = new Set(problems.filter((p) => p.l1).map((p) => normUrl(p.url)))
  for (const f of recall.families)
    for (const p of f.patterns)
      for (const q of p.problems) q.l1 = l1Urls.has(normUrl(q.url))
  await write('dsa-cold-recall.json', recall)
  return data
}

/* ---------------- System design case studies ---------------- */

function rewriteLinks($, root) {
  root.find('a[href]').each((_, node) => {
    const a = $(node)
    const href = a.attr('href')
    if (/^https?:\/\//.test(href)) {
      a.attr('target', '_blank').attr('rel', 'noopener noreferrer')
    } else if (href === 'index.html') {
      a.attr('href', CASE_STUDY_ROUTE)
    } else if (/^[\w-]+\.html$/.test(href)) {
      a.attr('href', `${CASE_STUDY_ROUTE}/${href.replace('.html', '')}`)
    } else if (href.startsWith('/')) {
      // Already a site route — an earlier pass resolved it. Leave it alone.
    } else if (!href.startsWith('#')) {
      // Points at a vault .md file that isn't on the site yet — keep the text, drop the link.
      a.replaceWith(a.contents())
    }
  })
}

function collectHeadings($, root) {
  const seen = new Set()
  return root
    .find('h2, h3')
    .toArray()
    .map((node) => {
      const h = $(node)
      let id = slugify(text(h)) || 'section'
      while (seen.has(id)) id += '-x'
      seen.add(id)
      h.attr('id', id)
      return { id, text: text(h), level: Number(node.tagName[1]) }
    })
}

function readHeader($) {
  const article = $('#content')
  return {
    title: text(article.find('h1').first()),
    subtitle: text(article.find('.subtitle').first()),
    meta: article
      .find('.meta span')
      .toArray()
      .map((s) => text($(s))),
  }
}

function stripHeader($, article) {
  article.find('h1, .subtitle, .meta, hr.rule, .docnav, #reveal').remove()
  // The first <hr> after the removed docnav/button is now a stray divider.
  const first = article.children().first()
  if (first.is('hr')) first.remove()
  article.find('[style]').removeAttr('style')
}

async function ingestCaseStudies() {
  const $index = await load(`${CASE_STUDIES_DIR}/index.html`)
  const indexArticle = $index('#content')

  const studies = indexArticle
    .find('.ncard')
    .toArray()
    .map((node) => {
      const card = $index(node)
      return {
        slug: card.attr('href').replace('.html', ''),
        title: text(card.find('h3')),
        summary: text(card.find('p')),
        tags: card
          .find('.pill')
          .toArray()
          .map((p) => ({
            label: text($index(p)),
            tone: { a: 'primary', g: 'success', w: 'warning', r: 'error' }[
              $index(p).attr('class').split(' ')[1]
            ],
          })),
        readingTime: text(card.find('.rt')),
      }
    })

  const indexHeader = readHeader($index)
  stripHeader($index, indexArticle)
  indexArticle.find('.cardgrid').prev('h2').remove()
  indexArticle.find('.cardgrid').remove()
  rewriteLinks($index, indexArticle)
  const indexHeadings = collectHeadings($index, indexArticle)

  const pages = []
  for (const study of studies) {
    const $ = await load(`${CASE_STUDIES_DIR}/${study.slug}.html`)
    const article = $('#content')
    const header = readHeader($)
    stripHeader($, article)
    rewriteLinks($, article)
    const headings = collectHeadings($, article)
    pages.push({ ...study, ...header, headings, html: inner(article) })
    console.log(`  parsed ${study.slug} (${headings.length} headings)`)
  }

  const data = {
    index: { ...indexHeader, headings: indexHeadings, html: inner(indexArticle) },
    studies: pages,
  }
  await write('case-studies.json', data)
  return data
}

/* ---------------- WebRTC revision cards ---------------- */

async function ingestWebRtc() {
  const $ = await load('01-System Design/04-hld/08-networking/deep/webRTC.html')

  const cards = $('.deck > .card')
    .toArray()
    .map((node, i) => {
      const card = $(node)
      card.find('[style]').removeAttr('style')
      const titleHtml = inner(card.find('.title')).replace(/<br\s*\/?>/g, ' ')
      return {
        id: `card-${String(i + 1).padStart(2, '0')}`,
        number: i + 1,
        cover: card.hasClass('cover'),
        topic: text(card.find('.topic')),
        title: text(card.find('.title').clone().find('br').replaceWith(' ').end()),
        titleHtml,
        subtitle: inner(card.find('.subtitle').first()),
        html: inner(card.find('.content')) || inner(card.find('.meta-block')),
      }
    })

  const data = { title: text($('.toolbar h1').clone().find('em').remove().end()), cards }
  await write('webrtc.json', data)
  return data
}

/* ---------------- DSA helper toolkits (Python + Java) ---------------- */

const UTILS = [
  { lang: 'python', label: 'Python helpers', file: 'py_dsa_utils.html', route: '/dsa/python-utils' },
  { lang: 'java', label: 'Java helpers', file: 'JavaDsaUtils.html', route: '/dsa/java-utils' },
]

async function ingestUtils({ lang, file }) {
  const $ = await load(`04-DSA-V2/00-index/04-code-helpers/${file}`)
  const main = $('main')

  // Twin page → its site route; the .py/.java source isn't on the site, so keep only the text.
  main.find('.meta a[href]').each((_, node) => {
    const a = $(node)
    const twin = UTILS.find((u) => u.file === a.attr('href'))
    if (twin) a.attr('href', twin.route).text(twin.label)
    else a.replaceWith(a.contents())
  })
  main.find('code.py').removeAttr('class')

  const sections = main
    .find('section.sec')
    .toArray()
    .map((node) => {
      const sec = $(node)
      return {
        id: sec.attr('id'),
        title: text(sec.find('h2')),
        lede: inner(sec.find('.lede')) || undefined,
        sheet: sec
          .find('.sheet .row')
          .toArray()
          .map((r) => ({ label: text($(r).find('.k')), code: $(r).find('.v').text() })),
        helpers: sec
          .find('.card')
          .toArray()
          .map((c) => {
            const card = $(c)
            const name = card.find('.cname')
            return {
              id: name.attr('id'),
              name: name.length ? text(name) : undefined,
              kind: text(card.find('.card-head .tag')) || undefined,
              doc: inner(card.find('.doc')) || undefined,
              code: card.find('pre.code code').text(),
            }
          }),
      }
    })

  const data = {
    lang,
    title: text(main.find('h1')),
    subtitle: text(main.find('.subtitle')),
    meta: inner(main.find('.meta')),
    stats: main
      .find('.stats .num')
      .toArray()
      .map((n) => ({ value: text($(n).find('b')), label: text($(n).find('span')) })),
    sections,
  }
  await write(`dsa-utils-${lang}.json`, data)
  return data
}

/* ---------------- AI systems (Markdown notes) ---------------- */

const AI_SYSTEMS_DOCS = [
  { slug: 'agentic-design', file: 'index_agentic_systems_design.md' },
]

/** `[C]` / `[I]` / `[B]` tier markers become chips the page can style. */
const TIERS = { C: 'core', I: 'important', B: 'breadth' }

async function ingestAiSystems(agenticSections = []) {
  const published = new Set(agenticSections.flatMap((s) => s.notes.map((n) => n.slug)))
  const docs = []
  for (const { slug, file } of AI_SYSTEMS_DOCS) {
    const md = await readFile(path.join(VAULT, AI_SYSTEMS_DIR, file), 'utf8')
    const $ = cheerio.load(marked.parse(md, { gfm: true, mangle: false, headerIds: false }))
    const body = $('body')

    const title = text(body.find('h1').first())
    body.find('h1').first().remove()

    // The opening blockquote is the note's metadata: created/revised, scope, router.
    const lead = body.find('blockquote').first()
    rewriteLinks($, lead)
    const meta = lead
      .find('p')
      .toArray()
      .flatMap((p) => inner($(p)).split('\n'))
      .map((line) => line.trim())
      .filter(Boolean)
    lead.remove()

    body.find('code').each((_, node) => {
      const code = $(node)
      const tier = /^\[([CIB])\]$/.exec(text(code))
      if (tier) code.replaceWith(`<span class="tier tier-${TIERS[tier[1]]}">${tier[1]}</span>`)
    })

    body.find(`a[href*="${path.basename(AGENTIC_DIR)}/"][href$=".md"]`).each((_, node) => {
      const a = $(node)
      const slug = agenticSlug(path.basename(a.attr('href') ?? ''))
      if (published.has(slug)) a.attr('href', `${AGENTIC_ROUTE}/${slug}`)
    })

    rewriteLinks($, body)
    const headings = collectHeadings($, body)
    docs.push({ slug, title, meta, headings, html: inner(body) })
    console.log(`  parsed ${file} (${headings.length} headings)`)
  }

  const data = { docs }
  await write('ai-systems.json', data)
  return data
}

/* ---------------- Game Day recall (02-Game-Day) ---------------- */

// Source files are Q&A recall grids: `## <emoji> A — Openers` bands, `###### 1. ⭐ "question"`,
// then a <details> holding the keyword bullets plus Flow / Trap / a vault link.
const GAME_DAY_FILES = [
  '01-PYTHON.md',
  '02-FASTAPI.md',
  '03-JAVA-SPRING.md',
  '04-LLM-FOUNDATIONS.md',
  '05-RAG.md',
  '06-AGENTIC-AI.md',
  '07-MCP-CONTEXT-ENGINEERING.md',
  '08-LLM-SERVING-INFERENCE.md',
  '09-AI-SAFETY-SECURITY-QUALITY.md',
  '11-ML-DL.md',
  '12-DATABASES.md',
  '15-REAL-TIME-SYSTEMS.md',
  '17-NLP-CLASSICAL.md',
  '18-REACT.md',
  '19-PROMPT-ENGINEERING.md',
  // Topic sections (`## 🎧 Voice pipeline`) with no A–F letters, questions numbered `0a`, `0b`, `1`…
  '20-UTKARSH-ARCHITECTURE.md',
  '21-JAVASCRIPT-TYPESCRIPT.md',
]

// 🏢 = reported asked in a real interview loop; the `**🏢 Asked at:**` lines under the heading say where.
const GAME_DAY_MARKS = { '⭐': 'decides', '🔥': 'trending', '📍': 'asked', '🏢': 'industry' }

/** `## 🎬 A — Openers` → letter + name. Appendix headings (♻️, 📝) have no letter. */
function parseBandHeading(raw) {
  const cleaned = raw.replace(/^[^\p{Letter}\p{Number}]+/u, '').trim()
  const band = /^([A-G])\s+—\s+(.*)$/.exec(cleaned)
  return band ? { letter: band[1], name: band[2] } : { letter: null, name: cleaned }
}

/** `1. ⭐ 🔥 "How do you pick?"` → number, marks, text. `0a.` keeps its letter as `suffix`. */
function parseQuestionHeading(raw) {
  const numbered = /^(\d+)([a-z]?)\.\s*(.*)$/.exec(raw.trim())
  if (!numbered) return null
  let rest = numbered[3]
  const marks = []
  for (const [glyph, mark] of Object.entries(GAME_DAY_MARKS)) {
    if (rest.includes(glyph)) {
      marks.push(mark)
      rest = rest.split(glyph).join('')
    }
  }
  // Merged questions carry a tag before the quote. A band tag (`*(D)* "Why …?"`) is kept; a drill
  // provenance tag (`🗣️ *(`jbtiq_ml` Q12 · S3 …)* "Why …?"`) is dropped. The quotes go either way.
  // Trend-scan badges (🆕 new to the vault, 🎯 a named company asked it) and 📝 (no vault note yet) may sit in front and are kept.
  rest = rest.trim().replace(/^🗣️\s*/, '')
  const badges = /^(?:(?:🆕|🎯|📝)\s*)+/.exec(rest)?.[0] ?? ''
  rest = rest.slice(badges.length)
  const prov = /^\*?\([^)]*\bQ\d+[^)]*\)\*?\s*/.exec(rest)
  if (prov) rest = rest.slice(prov[0].length)
  const tag = /^\*?(\([A-Z]\))\*?\s*/.exec(rest)
  const body = (tag ? rest.slice(tag[0].length) : rest)
    .trim()
    // `"Tell me about yourself." *(when the round is about Utkarsh)*`: the aside follows the closing quote.
    .replace(/["“”]\s*\*?\(([^)]*)\)\*?$/, ' ($1)')
    .replace(/^["“”]+|["“”]+$/g, '')
    .trim()
  return {
    number: Number(numbered[1]),
    ...(numbered[2] && { suffix: numbered[2] }),
    marks,
    text: [badges.replace(/\s+/g, ''), tag?.[1], body].filter(Boolean).join(' '),
  }
}

/**
 * `**🏢 Asked at:** Accenture — AI Engineer; Wipro — AI Engineer · **Round:** R1 · **Level:** Medium · **Bank:** Q001`
 * → { companies: [{ company, role }], round, level, bank }. Takes the paragraph's plain text; one entry per line.
 */
function parseAskedAt(paragraph) {
  return paragraph
    .split(/\n|(?=🏢\s*Asked at:)/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => /^🏢\s*Asked at:/.test(l))
    .map((line) => {
      const [head, ...fields] = line.replace(/^🏢\s*Asked at:\s*/, '').split(/\s+·\s+/)
      const entry = {
        companies: head
          .split(/\s*;\s*/)
          .filter(Boolean)
          .map((item) => {
            const [company, ...role] = item.split(/\s+—\s+/)
            return { company: company.trim(), role: role.join(' — ').trim() }
          }),
      }
      for (const f of fields) {
        const kv = /^(Round|Level|Bank):\s*(.*)$/i.exec(f.trim())
        if (kv) entry[kv[1].toLowerCase()] = kv[2].trim()
      }
      return entry
    })
}

/** `[[04-RAG/01-foundations/02-Naive RAG pipeline]]` → a readable label. No site route resolves yet. */
function parseVaultLinks(line) {
  return [...line.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => {
    const target = m[1].split('|')[0].trim()
    const leaf = target.split('/').pop() ?? target
    return { label: leaf.replace(/^\d+[a-z]?-/, '').replace(/-/g, ' ').trim(), target }
  })
}


// Vault h1s are shouty ("🧠 LLM FOUNDATIONS"). Split the emoji off and title-case the rest,
// preserving the acronyms, so cards and nav read as names rather than as headings.
const GAME_DAY_ACRONYMS = new Set(['LLM', 'RAG', 'MCP', 'NLP', 'ML', 'DL', 'AI', 'API', 'GIL'])

function prettifyTitle(raw) {
  const m = /^([^\p{Letter}\p{Number}]*)(.*)$/u.exec(raw.trim())
  const icon = (m?.[1] ?? '').trim()
  const words = (m?.[2] ?? raw).trim()
  const title = words
    .split(/(\s+|[&/()-])/)
    .map((w) => {
      if (!/\p{Letter}/u.test(w)) return w
      const bare = w.replace(/[^\p{Letter}]/gu, '')
      if (GAME_DAY_ACRONYMS.has(bare.toUpperCase()) && w === w.toUpperCase()) return bare.toUpperCase()
      if (/^FASTAPI$/i.test(bare)) return 'FastAPI'
      if (/^JAVASCRIPT$/i.test(bare)) return 'JavaScript'
      if (/^TYPESCRIPT$/i.test(bare)) return 'TypeScript'
      return w === w.toUpperCase() ? w.charAt(0) + w.slice(1).toLowerCase() : w
    })
    .join('')
  return { icon, title }
}

/**
 * `[[04-RAG/01-foundations/02-Naive RAG pipeline]]` → "Naive RAG pipeline".
 * Those notes aren't on the site yet, so the target becomes readable text rather than a dead link.
 */
const escapeHtml = (t) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const vaultRefSpan = (raw, resolve) => {
  const [target, alias] = String(raw).split('|')
  const leaf = alias ?? (target.split('/').pop() ?? target)
  const label = leaf.replace(/^\d+[a-z]?-/, '').replace(/\.md$/, '').trim()
  const href = resolve?.(target.trim())
  if (href) return `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`
  return `<span class="vault-ref" title="${escapeHtml(target.trim())}">${escapeHtml(label)}</span>`
}

/**
 * A wikilink whose alias holds Markdown (`[[x/42-tasks|`TaskGroup`]]`, `|__slots__`) is split by marked
 * into text + <code>/<strong> + text, so the DOM pass never sees it whole. Outside code fences, turn it
 * into a .md link before parsing; the `a[href$=".md"]` pass then routes it like any note link.
 */
function linkMarkdownAliases(md) {
  return md
    .split(/(^```[\s\S]*?^```)/m)
    .map((part, i) =>
      i % 2 ? part : part.replace(/\[\[([^\]|\\]+)\\?\|([^\]]*[`*_][^\]]*)\]\]/g, (_, target, alias) =>
        `[${alias}](${encodeURI(target.trim())}.md)`),
    )
    .join('')
}

function flattenVaultRefs(html) {
  return html.replace(/\[\[([^\]]+)\]\]/g, (_, raw) => vaultRefSpan(raw))
}

/**
 * Same rewrite, but over the DOM so it skips code and diagrams.
 *
 * Mermaid uses `[[label]]` for a subroutine node, so a blind string replace turns a valid
 * diagram into a broken one. Run this after `promoteMermaidFences` and it never sees either.
 */
function flattenVaultRefsWithin($, body, resolve) {
  const SKIP = new Set(['pre', 'code', 'script', 'style'])
  const walk = (node) => {
    for (const child of $(node).contents().toArray()) {
      if (child.type === 'text') {
        const t = child.data ?? ''
        if (!t.includes('[[')) continue
        const html = t.replace(/(\[\[[^\]]+\]\])|([^[]+|\[)/g, (m, ref, lit) =>
          ref ? vaultRefSpan(ref.slice(2, -2), resolve) : escapeHtml(lit),
        )
        if (html !== t) $(child).replaceWith(html)
      } else if (child.type === 'tag' && !SKIP.has(child.name) && !$(child).hasClass('mermaid')) {
        walk(child)
      }
    }
  }
  walk(body)
}

/** Prose siblings of the recall grids: the runbook and the STAR story bank. */
const GAME_DAY_DOCS = [
  { slug: 'runbook', file: '00-index.md' },
  { slug: 'stories', file: '16-PROJECT-STORIES.md' },
]

async function ingestGameDayDocs() {
  const docs = []
  for (const { slug, file } of GAME_DAY_DOCS) {
    const md = await readFile(path.join(VAULT, GAME_DAY_DIR, file), 'utf8')
    const $ = cheerio.load(marked.parse(md, { gfm: true, mangle: false, headerIds: false }))
    const body = $('body')

    const { icon, title } = prettifyTitle(
      text(body.find('h1').first())
        .replace(/\s*—\s*(Interview Day Recall|Index & Runbook)\s*$/i, '')
        .trim(),
    )
    body.find('h1').first().remove()

    const lead = body.find('blockquote').first()
    rewriteLinks($, lead)
    const meta = lead
      .find('p')
      .toArray()
      .flatMap((p) => inner($(p)).split('\n'))
      .map((l) => l.trim())
      .filter(Boolean)
    lead.remove()

    rewriteLinks($, body)
    // Flatten wiki refs in the DOM *before* collecting headings, or the TOC keeps the `[[…]]`.
    body.html(flattenVaultRefs(inner(body)))
    const headings = collectHeadings($, body)
    docs.push({ slug, icon, title, meta: meta.map(flattenVaultRefs), headings, html: inner(body) })
    console.log(`  parsed ${file} (${headings.length} headings)`)
  }
  await write('game-day-docs.json', { docs })
  return docs
}

/* ---------------- AI-assisted coding (06-AI Assisted Coding) ---------------- */

const AI_CODING_DIR = '06-AI Assisted Coding'
const AI_CODING_ROUTE = '/ai-coding'
/** The from-scratch checklist and its hands-on practice set; they link to each other by wiki ref. */
const AI_CODING_DOCS = [
  { slug: 'checklist', file: 'index-ai-coding-patterns.md', label: 'From-scratch checklist' },
  { slug: 'practice', file: '01-llm-coding-rounds-practice.md', label: 'LLM coding rounds practice set' },
]

async function ingestAiCodingDocs() {
  const routes = new Map(AI_CODING_DOCS.map((d) => [d.file.replace(/\.md$/, ''), `${AI_CODING_ROUTE}/${d.slug}`]))
  const resolve = (target) => routes.get(target.split('/').pop().replace(/\.md$/, ''))
  // A wiki ref's label is the file stem; give the sibling links their readable names.
  const relabel = ($) => {
    for (const d of AI_CODING_DOCS) {
      $(`a[href="${AI_CODING_ROUTE}/${d.slug}"]`).each((_, a) => {
        if (/^[\w-]+$/.test(text($(a)))) $(a).text(d.label)
      })
    }
  }
  const docs = []
  for (const { slug, file } of AI_CODING_DOCS) {
    const md = await readFile(path.join(VAULT, AI_CODING_DIR, file), 'utf8')
    const $ = cheerio.load(marked.parse(md, { gfm: true, mangle: false, headerIds: false }))
    const body = $('body')

    const { icon, title } = prettifyTitle(text(body.find('h1').first()))
    body.find('h1').first().remove()

    // The opening blockquote(s) carry the parent link, dates and run notes: show them as the meta box.
    const meta = []
    while (body.children().first().is('blockquote')) {
      const lead = body.children().first()
      rewriteLinks($, lead)
      flattenVaultRefsWithin($, lead, resolve)
      relabel($)
      meta.push(...lead.find('p').toArray().flatMap((p) => inner($(p)).split('\n')).map((l) => l.trim()).filter(Boolean))
      lead.remove()
    }

    promoteMermaidFences($, body)
    flattenVaultRefsWithin($, body, resolve)
    rewriteLinks($, body)
    relabel($)
    const headings = collectHeadings($, body)
    docs.push({ slug, icon, title, meta, headings, html: inner(body) })
    console.log(`  parsed ${file} (${headings.length} headings)`)
  }
  await write('ai-coding-docs.json', { docs })
  return docs
}

/* ---------------- Snippet banks (07-python/00-index, 08-java/00-index) ---------------- */

/** Predict-the-output drills. Each answer is a `<details>` toggle in the Markdown; the site keeps it closed. */
const PYTHON_DOCS = [{ slug: 'snippet-questions', file: '07-python/00-index/00-python-questions.md' }]
/** The Java twin, written from `08-java/00-index/java_snippet_questions_prompt_v1.md` in the same format. */
const JAVA_DOCS = [
  { slug: 'snippet-questions', file: '08-java/00-index/00-java-questions.md' },
  { slug: 'section-map', file: '08-java/00-index/java_index_v3.md' },
]
/** The Spring pillar's section map (owners, per-note table, gaps, open corrections). */
const SPRING_DOCS = [{ slug: 'section-map', file: '09-spring/00-index/spring_index_v2.md' }]
/** The FastAPI and React pillars' section maps (owners, per-note table, gaps, open corrections). */
const FASTAPI_DOCS = [{ slug: 'section-map', file: '10-fast-api/00-index/fastapi_index_v2.md' }]
const REACT_DOCS = [{ slug: 'section-map', file: '14-React/00-Index/react_index_v3.md' }]

/** A toggle's kind from its title: the answer is `success`, a 🔍 Go deeper block is `example`. */
const toggleKind = (title) => (/go deeper/i.test(title) ? 'example' : 'success')

/**
 * Answer toggles → closed `<details class="callout …">`. Two sources: Lydia-Hallie-style HTML
 * (`<details><summary><b>Answer</b></summary>` … `</details>`, nested for 🔍 Go deeper) and Obsidian
 * callouts (`> [!success]- Answer`). marked doesn't nest a details body reliably, so each body is
 * rendered on its own and dropped back in through a placeholder paragraph.
 */
function renderCallouts(md, resolve) {
  const blocks = []
  const lines = md.split('\n')
  const out = []
  let fence = false
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*```/.test(lines[i])) fence = !fence
    const html = !fence && /^<details><summary>(?:<b>)?(.*?)(?:<\/b>)?<\/summary>\s*$/.exec(lines[i])
    if (html) {
      const body = []
      let depth = 1
      let inner = false
      while (++i < lines.length) {
        if (/^\s*```/.test(lines[i])) inner = !inner
        if (!inner && /^<details>/.test(lines[i])) depth++
        if (!inner && /^<\/details>\s*$/.test(lines[i]) && --depth === 0) break
        body.push(lines[i])
      }
      const title = html[1].trim()
      blocks.push(
        `<details class="callout callout-${toggleKind(title)}"><summary>${escapeHtml(title)}</summary>${renderCallouts(body.join('\n'), resolve)}</details>`,
      )
      out.push('', `CALLOUTBLOCK${blocks.length - 1}`, '')
      continue
    }
    const head = !fence && /^> \[!(\w+)\][-+]?\s*(.*)$/.exec(lines[i])
    if (!head) {
      out.push(lines[i])
      continue
    }
    const body = []
    while (i + 1 < lines.length && lines[i + 1].startsWith('>')) body.push(lines[++i].replace(/^> ?/, ''))
    const [, kind, title] = head
    blocks.push(
      `<details class="callout callout-${kind}"><summary>${escapeHtml(title || kind)}</summary>${renderCallouts(body.join('\n'), resolve)}</details>`,
    )
    out.push('', `CALLOUTBLOCK${blocks.length - 1}`, '')
  }
  const $ = cheerio.load(marked.parse(out.join('\n'), { gfm: true, mangle: false, headerIds: false }))
  const body = $('body')
  promoteMermaidFences($, body)
  // `[alias](note.md)` links (from linkMarkdownAliases) resolve to site routes before rewriteLinks flattens them.
  if (resolve) body.find('a[href$=".md"]').each((_, node) => {
    const target = resolve($(node).attr('href') ?? '')
    if (target) $(node).attr('href', target)
  })
  flattenVaultRefsWithin($, body, resolve)
  rewriteLinks($, body)
  return inner(body).replace(/<p>CALLOUTBLOCK(\d+)<\/p>/g, (_, k) => blocks[Number(k)])
}

async function ingestSnippetDocs(list, outFile, resolve) {
  const docs = []
  for (const { slug, file, demote } of list) {
    const md = await readFile(path.join(VAULT, file), 'utf8')
    const h1 = /^# (.*)$/m.exec(md)
    const { icon, title } = prettifyTitle(h1[1])
    // The opening blockquote is the meta box; the rest is the drill.
    const rest = md.slice(h1.index + h1[0].length).replace(/^\s+/, '')
    const lead = /^((?:>.*\n)+)/.exec(rest)
    const meta = lead
      ? lead[1]
          .split('\n')
          .map((l) => l.replace(/^> ?/, '').trim())
          .filter(Boolean)
          // Meta lines skip the DOM pass below, so their wikilinks (template, older index) are resolved here.
          .map((l) => marked.parseInline(l).replace(/\[\[([^\]]+)\]\]/g, (_, raw) => vaultRefSpan(raw, resolve)))
      : []
    // Aliases holding code (`[[…|`equals`]]`) need the same rewrite the note series get, or marked splits them.
    const src = lead ? rest.slice(lead[0].length) : rest
    const $ = cheerio.load(renderCallouts(resolve ? linkMarkdownAliases(src) : src, resolve))
    const body = $('body')
    if (demote) demoteHeadings($, body)
    const headings = collectHeadings($, body)
    // Questions are `######` headings, too small to read as question titles: show them as h4 with an id
    // so a link can point at `#q-26`. (h4 stays out of the contents rail, which lists h2 and h3.)
    // Each question (heading, snippet, options, answer, the rule after it) is wrapped in a
    // <section class="snippet-q" data-level="high|medium|low" data-trap> so the page can filter by tag.
    body.find('h6').each((_, node) => {
      const h = $(node)
      const label = text(h)
      const n = /^(\d+)\./.exec(label)
      const level = /High/.test(label) ? 'high' : /Medium/.test(label) ? 'medium' : 'low'
      const trap = /Trap/.test(label) ? ' data-trap="1"' : ''
      const rest = h.nextUntil('h6, h2, h1')
      const html = `<h4${n ? ` id="q-${n[1]}"` : ''}>${h.html()}</h4>` + rest.toArray().map((el) => $.html(el)).join('')
      rest.remove()
      h.replaceWith(`<section class="snippet-q" data-level="${level}"${trap}>${html}</section>`)
    })
    docs.push({ slug, icon, title, meta, headings, html: inner(body) })
    console.log(`  parsed ${file} (${headings.length} headings, ${body.find('details.callout-success').length} answers)`)
  }
  await write(outFile, { docs })
  return docs
}

/*
 * Model answers: `02-Game-Day/model-answers/<recall-stem>/NN-slug.md`, one per question, linked from the
 * recall entry by `**🎤 Model answer:** [[…]]`. The format comes from the vault's
 * `meta_prompts/model_answer_prompt_v1.md`, so it's regular enough to read from the Markdown source:
 * a Spine line, 🎯/🪤 lead lines, and `<details><summary><b>…</b></summary> … </details>` blocks under
 * `## 🪜` (stages) and `## 🔁` (follow-ups). marked doesn't nest a details body reliably, so each body is
 * cut out here and rendered on its own.
 */
const MODEL_ANSWER_TYPES = {
  '🩺': 'diagnose', '🏗️': 'design', '⚖️': 'trade-off', '📖': 'concept', '📣': 'story',
  // Python edition (meta_prompts/python_model_answer_prompt_v1.md)
  '🔬': 'mechanism', '🐛': 'debug', '🧪': 'predict',
  // AI-systems edition (meta_prompts/ai_model_answer_prompt_v1.md)
  '🛡️': 'threat',
  // Real-time & voice pack (meta_prompts/voice_realtime_model_answer_prompt_v1.md)
  '🏛️': 'defend',
  // Databases pack (meta_prompts/databases_model_answer_prompt_v1.md)
  '✍️': 'query',
}

function mdToHtml(md) {
  const $ = cheerio.load(marked.parse(md.trim(), { gfm: true, mangle: false, headerIds: false }))
  const body = $('body')
  promoteMermaidFences($, body)
  promoteExperimentBlocks($, body)
  flattenVaultRefsWithin($, body)
  return inner(body)
}

/*
 * Experiment blocks (template §5, "one sub-block per experiment"): a paragraph that is only
 * `**Experiment N — Name.**`, then its what / **Why?** / *Best suited…* paragraphs and any lists.
 * Consecutive blocks become one `.exp-list` card with a tagged, titled section per experiment.
 * A block ends at the next experiment, a table, a heading, a rule, or a `**Why this matters:**` line.
 */
function promoteExperimentBlocks($, body) {
  const marker = (el) => {
    if (el.tagName !== 'p') return null
    const p = $(el)
    const only = p.children().length === 1 && p.children().first().is('strong') && text(p) === text(p.children().first())
    return only ? /^Experiment\s+(\d+)\s*[—–-]\s*(.+?)\.?$/.exec(text(p)) : null
  }
  const stops = (el) =>
    ['table', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'figure'].includes(el.tagName) ||
    (el.tagName === 'p' && /^Why this matters:/i.test(text($(el))))

  const nodes = body.children().toArray()
  let list = null
  for (let i = 0; i < nodes.length; i++) {
    const m = marker(nodes[i])
    if (!m) {
      if (stops(nodes[i])) list = null
      continue
    }
    if (!list) {
      list = $('<div class="exp-list"></div>')
      $(nodes[i]).before(list)
    }
    const section = $('<section class="exp"></section>')
    section.append($('<span class="exp-tag"></span>').text(`Experiment ${m[1]}`))
    section.append($('<h4 class="exp-title"></h4>').text(m[2]))
    $(nodes[i]).remove()
    while (i + 1 < nodes.length && !marker(nodes[i + 1]) && !stops(nodes[i + 1])) {
      const el = $(nodes[++i])
      // A paragraph that is only italics is the "best suited when" line: muted, not emphasised.
      if (el.is('p') && el.children().length === 1 && el.children().first().is('em') && text(el) === text(el.children().first())) {
        el.addClass('exp-best').html(el.children().first().html())
      }
      section.append(el)
    }
    list.append(section)
  }
}

const mdInline = (md) => flattenVaultRefs(marked.parseInline(md.trim()))

function parseModelAnswer(md) {
  const line = (re) => re.exec(md)?.[1]?.trim()
  // The header line is the blockquote right under the title; only ⭐ questions start with ⭐.
  const meta = line(/^# 🎤[^\n]*\n>\s*([^\n]*)$/m) ?? ''
  const type = Object.entries(MODEL_ANSWER_TYPES).find(([glyph]) => meta.includes(glyph))?.[1] ?? 'diagnose'

  const at = (marker) => {
    const i = md.indexOf(marker)
    return i === -1 ? md.length : i
  }
  const walkStart = at('## 🪜')
  const followStart = at('## 🔁')
  const dontStart = at("## 🚫 Don't say")

  const answer = {
    type,
    spine: (line(/^\*\*🧭 Spine:\*\*\s*(.*)$/m) ?? '').split(/\s+→\s+/).filter(Boolean),
    testing: mdInline(line(/^>\s*🎯\s*\*\*What they're testing:\*\*\s*(.*)$/m) ?? ''),
    trap: mdInline(line(/^>\s*🪤\s*\*\*The trap:\*\*\s*(.*)$/m) ?? ''),
    speakTime: line(/Time to speak:\s*([^·\n]+)/),
    spoken: '',
    stages: [],
    followUps: [],
    dontSay: [],
    links: parseVaultLinks(line(/^\*\*🔗 Depth:\*\*\s*(.*)$/m) ?? '').filter((l) => !/^\d+-[A-Z-]+$/.test(l.target)),
  }
  const warning = line(/^>\s*⚠️\s*\*\*Fill before use\.\*\*\s*(.*)$/m)
  if (warning) answer.warning = mdInline(warning)
  // No 🗺️ Answer map since template v1.6 (30 Nov 2026): the Spine, drawn as step chips, is the overview.

  for (const m of md.matchAll(/<details><summary>(.*?)<\/summary>\n([\s\S]*?)\n<\/details>/g)) {
    const summary = m[1]
    const title = summary.replace(/<code>.*?<\/code>/g, '').replace(/<\/?b>/g, '').trim()
    const html = mdToHtml(m[2])
    const pos = m.index ?? 0

    if (/🎤 The spoken answer/.test(title)) {
      answer.spoken = html
    } else if (pos > walkStart && pos < followStart) {
      // `N · Stage name — the claim`; the claim is required by the template but a missing one
      // must not drop the stage.
      const s = /^(\d+)\s*·\s*(.*?)(?:\s+—\s+(.*))?$/.exec(title)
      if (s) answer.stages.push({ number: Number(s[1]), name: s[2], claim: s[3] ? mdInline(s[3]) : '', html })
      else console.warn(`  ⚠ ${chartSource}: stage heading not parsed: ${title}`)
    } else if (pos > followStart && pos < dontStart) {
      const f = /^F(\d+)\s*·\s*(.*)$/.exec(title)
      const tag = /<code>(\w+)<\/code>/.exec(summary)?.[1]
      if (f) answer.followUps.push({ number: Number(f[1]), question: mdInline(f[2]), tag: tag ?? 'probe', html })
    }
  }

  const dont = md.slice(dontStart, at('**🔗 Depth:**'))
  answer.dontSay = [...dont.matchAll(/^-\s+(.*)$/gm)].map((d) => mdInline(d[1]))
  return answer
}

async function ingestGameDay() {
  const topics = []

  for (const file of GAME_DAY_FILES) {
    const md = await readFile(path.join(VAULT, GAME_DAY_DIR, file), 'utf8')
    const $ = cheerio.load(marked.parse(md, { gfm: true, mangle: false, headerIds: false }))
    const body = $('body')

    const { icon, title } = prettifyTitle(
      text(body.find('h1').first()).replace(/\s*—\s*Interview Day Recall\s*$/i, ''),
    )
    const lead = body.find('blockquote').first()
    const meta = lead
      .find('p')
      .toArray()
      .flatMap((p) => inner($(p)).split('\n'))
      .map((l) => l.trim())
      .filter(Boolean)

    const number = Number(/^(\d+)/.exec(file)?.[1] ?? 0)
    const slug = slugify(file.replace(/^\d+-/, '').replace(/\.md$/, ''))

    const bands = []
    let band = null
    let question = null

    body.children().each((_, node) => {
      const el = $(node)
      const tag = (node.tagName ?? '').toLowerCase()

      if (tag === 'h2') {
        const { letter, name } = parseBandHeading(text(el))
        // 03-JAVA-SPRING already has a G band; the 🏢 G band added later must not reuse its id.
        let id = `${slug}-${letter ? letter.toLowerCase() : slugify(name)}`
        if (bands.some((b) => b.id === id)) id = `${id}-${slugify(name)}`
        band = { id, letter, name, questions: [] }
        bands.push(band)
        question = null
        return
      }

      if (tag === 'h6') {
        const parsed = parseQuestionHeading(text(el))
        if (!parsed || !band) return
        question = { id: `${slug}-q${parsed.number}${parsed.suffix ?? ''}`, ...parsed, points: [], links: [], blocks: [] }
        band.questions.push(question)
        return
      }

      if (!question) return

      // A question owns everything up to the next heading: a badge blockquote, the recall
      // <details>, and — where a phrasing drill was folded in — a Hint and a Recall-points block.
      if (tag === 'p' && /^🏢\s*Asked at:/.test(text(el).trim())) {
        // Where it was asked: shown as chips, kept out of the question body.
        question.askedAt = [...(question.askedAt ?? []), ...parseAskedAt(el.text())]
      } else if (tag === 'blockquote') {
        question.badge = text(el).replace(/^[^\p{Letter}\p{Number}]+/u, '').trim() || undefined
      } else if (tag === 'p' && /Phrasing drill/i.test(text(el))) {
        question.drillPrompt = text(el).replace(/^.*?Phrasing drill\s*—?\s*/i, '').trim()
      } else if (tag === 'p' && /Model answer:/.test(text(el))) {
        // A question whose recall blocks were retired for a model answer carries just this link.
        question.modelAnswerTarget = parseVaultLinks(text(el))[0]?.target
      } else if ((tag === 'pre' || tag === 'ul' || tag === 'ol') && !question.modelAnswerTarget && !question.blocks.length) {
        // Snippet questions ("What renders after one click?") carry their code and A–D options
        // between the heading and the answer; they're part of the question, shown before expanding.
        question.prompt = (question.prompt ?? '') + $.html(el)
      } else if (tag === 'details') {
        question.blocks.push(el)
      }
    })

    // Fold each question's <details> blocks into one answer shape.
    for (const b of bands) {
      for (const q of b.questions) {
        const blocks = q.blocks
        delete q.blocks
        const find = (re) => blocks.find((el) => re.test(text(el.find('> summary').first())))
        const recall = blocks.find((el) => text(el.find('> summary').first()).trim() === '🔑')
        const hint = find(/Hint/i)
        const points = find(/Recall points/i)

        const readBlock = (el) => {
          if (!el) return null
          const out = {
            points: el.find('> ul > li').toArray().map((li) => inner($(li))),
            links: [],
          }
          for (const para of el.find('> p').toArray()) {
            for (const line of ($(para).html() ?? '').split('\n')) {
              const m = /^<strong>(?:<b>)?([^<]+)(?:<\/b>)?<\/strong>\s*(.*)$/.exec(line.trim())
              if (!m) continue
              const [, key, value] = m
              if (/^Flow/i.test(key)) out.flow = value.trim()
              else if (/^Trap/i.test(key)) out.trap = value.trim()
              // `🧪 Run it on LeetCode (free): [176 …](https://…)` — external practice links, opened in a new tab.
              else if (/Run it/i.test(key)) out.practice = value.trim().replace(/<a href="(https?:[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener noreferrer"')
              else if (/^One-liner/i.test(key)) out.oneLiner = value.trim().replace(/^["“”]+|["“”]+$/g, '')
              else if (/^Follow-up/i.test(key)) out.followUp = value.trim()
              else if (/Model answer/i.test(key)) out.modelAnswer = parseVaultLinks(value)[0]?.target
              else if (key.includes('→') || /^Note/i.test(key)) out.links.push(...parseVaultLinks(value))
            }
          }
          return out
        }

        // Primary answer: the 🔑 recall block, or the drill's recall points when that is all there is.
        const primary = readBlock(recall) ?? readBlock(points)
        if (primary) {
          q.points = primary.points
          q.links = primary.links
          if (primary.flow) q.flow = primary.flow
          if (primary.trap) q.trap = primary.trap
          if (primary.practice) q.practice = primary.practice
          if (primary.oneLiner) q.oneLiner = primary.oneLiner
          if (primary.modelAnswer) q.modelAnswerTarget = primary.modelAnswer
        }

        // A drill only survives separately when it sits alongside a real recall block.
        if (recall && points) {
          const d = readBlock(points)
          q.drill = {
            prompt: q.drillPrompt,
            badge: q.badge,
            hint: hint ? text(hint).replace(/^💡\s*Hint\s*/i, '').trim() : undefined,
            points: d.points,
            oneLiner: d.oneLiner,
            followUp: d.followUp,
            links: d.links,
          }
        }
        delete q.drillPrompt
      }
    }

    // "Merged from jbtiq_ml.md — 19 Sep 2026" is vault bookkeeping, not something to read on the
    // day. Those questions are part of the topic: fold every such band into one neutral group.
    // "Added from the Aug 2026 trend scan — 24 Aug" says something useful; keep it, but say it plainly.
    for (const b of bands) {
      const scan = /^Added from the (\w+ \d{4}) trend scan/i.exec(b.name)
      if (scan) {
        b.name = `Trend scan — ${scan[1]}`
        b.id = `${slug}-trend-scan`
      }
    }

    const isProvenance = (b) => /^Merged from/i.test(b.name)
    const merged = bands.filter(isProvenance)
    if (merged.length > 0) {
      const first = merged[0]
      first.name = 'More questions'
      first.id = `${slug}-more`
      first.questions = merged.flatMap((b) => b.questions)
      for (const extra of merged.slice(1)) extra.questions = []
    }

    const withQuestions = bands.filter((b) => b.questions.length > 0)
    const count = withQuestions.reduce((n, b) => n + b.questions.length, 0)

    // Full model answers go in their own lazily-loaded file; the topic keeps only what the card
    // shows before one is opened.
    const answers = {}
    for (const q of withQuestions.flatMap((b) => b.questions)) {
      const target = q.modelAnswerTarget
      delete q.modelAnswerTarget
      if (!target) continue
      try {
        chartSource = `${target}.md`
        const answer = parseModelAnswer(await readFile(path.join(VAULT, GAME_DAY_DIR, `${target}.md`), 'utf8'))
        answers[q.id] = answer
        q.modelAnswer = { type: answer.type, spine: answer.spine }
      } catch (err) {
        console.warn(`  ⚠ ${file} Q${q.number}: model answer ${target} not readable (${err.code ?? err.message})`)
      }
    }
    const answerCount = Object.keys(answers).length
    if (answerCount > 0) {
      await write(`model-answers-${slug}.json`, answers)
      console.log(`  parsed ${answerCount} model answers for ${file}`)
    }
    topics.push({ slug, number, icon, title, meta, bands: withQuestions })
    console.log(`  parsed ${file} → ${count} questions in ${withQuestions.length} bands`)
  }

  for (const topic of topics) await write(`game-day-${topic.slug}.json`, topic)

  // Question text is ~76 KB — too much for manifest.json, which ships in the main bundle.
  // It lives in its own file, loaded lazily by global search.
  await write(
    'game-day-search.json',
    topics.flatMap((t) =>
      t.bands.flatMap((b) =>
        b.questions.map((q) => ({ id: q.id, text: q.text, topic: t.slug, topicTitle: t.title, band: b.letter ?? b.name })),
      ),
    ),
  )
  const industry = await writeGameDayIndustry(topics)
  const docs = await ingestGameDayDocs()
  return { topics, docs, industry }
}

/**
 * Every 🏢 question across the recall files, flat, so `/game-day/industry` doesn't load each topic.
 * `asks` counts company entries over all its `Asked at` lines; a 🏢 with no line (Java's Aug 2026 scan) has 0.
 */
async function writeGameDayIndustry(topics) {
  const questions = topics.flatMap((t) =>
    t.bands.flatMap((b) =>
      b.questions
        .filter((q) => q.marks.includes('industry'))
        .map((q) => ({
          id: q.id,
          topic: t.slug,
          topicTitle: t.title,
          number: q.number,
          ...(q.suffix && { suffix: q.suffix }),
          text: q.text,
          band: b.letter ?? b.name,
          marks: q.marks,
          askedAt: q.askedAt ?? [],
          asks: (q.askedAt ?? []).reduce((n, a) => n + a.companies.length, 0),
        })),
    ),
  )
  const byCompany = new Map()
  for (const q of questions) {
    for (const a of q.askedAt) {
      for (const { company } of a.companies) {
        const c = byCompany.get(company) ?? { company, asks: 0, questions: new Set() }
        c.asks += 1
        c.questions.add(q.id)
        byCompany.set(company, c)
      }
    }
  }
  const companies = [...byCompany.values()]
    .map((c) => ({ company: c.company, asks: c.asks, questions: c.questions.size }))
    .sort((a, b) => b.asks - a.asks || a.company.localeCompare(b.company))
  const banks = new Set(questions.flatMap((q) => q.askedAt.map((a) => a.bank).filter(Boolean)))
  const data = {
    totals: {
      questions: questions.length,
      asks: questions.reduce((n, q) => n + q.asks, 0),
      companies: companies.length,
      bankRows: banks.size,
    },
    companies,
    questions,
  }
  await write('game-day-industry.json', data)
  console.log(`  industry: ${questions.length} questions, ${data.totals.asks} asks, ${companies.length} companies, ${banks.size} bank rows`)
  return data.totals
}

/* ---------------- Agentic design decisions (06-ai-systems/agentic-design) ---------------- */

const AGENTIC_DIR = '01-System Design/06-ai-systems/agentic-design'
const numericSort = (a, b) =>
  (Number(/^(\d+)/.exec(a)?.[1] ?? 0) - Number(/^(\d+)/.exec(b)?.[1] ?? 0)) || a.localeCompare(b)
const agenticSlug = (name) => slugify(name.replace(/\.md$/, '').replace(/^\d+[a-z]?-/, ''))
const AGENTIC_ROUTE = '/system-design/agentic-design'

const AGENTIC_SECTIONS = {
  '01-framing': 'Framing the round',
  '02-reference-architecture': 'Reference architecture',
  '03-control-flow': 'Control flow & orchestration',
  '04-tool-layer': 'Tool layer design',
  '05-memory-state': 'Memory, state & context',
  '06-multi-agent': 'Multi-agent topology',
  '07-durable-execution': 'Durable execution',
  '08-reliability': 'Reliability engineering',
  '09-latency': 'Latency & streaming',
  '10-cost': 'Cost modelling & optimisation',
  '11-safety-security': 'Safety, security & governance',
  '12-eval-observability': 'Evaluation & observability',
  '13-deployment': 'Deployment, versioning & scaling',
  '14-canonical-problems': 'Canonical design problems',
  '15-architect-lens': 'Architect lens',
}

/**
 * The metadata blockquote, read as text. Two shapes:
 * labelled — `Category: … · Round Relevance: High · Depth Tier: CORE · Created: …`
 * positional (Python v5 notes) — `CORE · Senior · Language Fundamentals … · Created 20 Sep 2026 · Revised …`
 */
function parseDecisionMeta(blockquoteText) {
  const fields = {}
  for (const part of blockquoteText.split('·')) {
    const m = /^\s*([^:]+):\s*(.+?)\s*$/.exec(part)
    if (m) {
      fields[m[1].trim().toLowerCase()] = m[2].trim()
      continue
    }
    const p = part.trim()
    if (/^(CORE|SUPPORTING|BREADTH)$/i.test(p)) fields['depth tier'] = p
    else if (/^(Senior|Architect|Staff)$/i.test(p)) fields['seniority relevance'] = p
    else if (/^Created\s+/i.test(p)) fields['created'] = p.replace(/^Created\s+/i, '')
    // `Index 006` / `Index 032a` (voice notes): the topic's place in its index, used for ordering.
    else if (/^Index\s+\d+[a-z]?$/i.test(p)) fields['index'] = p.replace(/^Index\s+/i, '')
    else if (p && !/^Revised\s+/i.test(p) && !fields['category']) fields['category'] = p
  }
  return {
    category: fields['category'],
    relevance:
      fields['round relevance'] ?? fields['architect relevance'] ?? fields['seniority relevance'],
    tier: (fields['depth tier'] ?? (/^(CORE|SUPPORTING|BREADTH)$/i.test(fields['tier'] ?? '') ? fields['tier'] : '')).toUpperCase(),
    created: fields['created'],
    index: fields['index'],
    priority: fields['priority'],
    status: fields['status'],
  }
}

/**
 * `marked` turns a ```mermaid fence into `<pre><code class="language-mermaid">`, which renders
 * as source. The site draws diagrams from `.mermaid` inside a `figure`, so promote them.
 */
function promoteMermaidFences($, body) {
  body.find('pre > code.language-mermaid').each((_, node) => {
    const code = $(node)
    const figure = $('<figure></figure>').append($('<div class="mermaid"></div>').text(code.text()))
    code.parent().replaceWith(figure)
  })
  promoteChartFences($, body)
}

/*
 * ```chart fences: a small, library-neutral chart spec written in the vault as YAML (see
 * `ChartSpec` in src/content/types.ts). Validated here so a typo fails the ingest instead of
 * rendering a broken chart; the site draws it with Observable Plot (src/lib/chart.ts).
 */
const CHART_TONES = new Set(['primary', 'warn', 'bad', 'ok', 'muted', 'accent'])
const CHART_ANNOTATIONS = new Set(['band', 'vline', 'hline', 'gap', 'point', 'region'])

function validateChart(spec, where) {
  const fail = (msg) => {
    throw new Error(`chart in ${where}: ${msg}`)
  }
  const isNum = (n) => typeof n === 'number' && Number.isFinite(n)
  const isPair = (p) => Array.isArray(p) && p.length === 2 && isNum(p[0]) && isNum(p[1])
  if (!spec || typeof spec !== 'object') fail('not a mapping')
  if (!['line', 'bar'].includes(spec.type)) fail(`type must be line or bar, got ${spec.type}`)
  for (const axis of ['x', 'y']) {
    const a = spec[axis] ?? {}
    if (a.domain && !isPair(a.domain)) fail(`${axis}.domain must be [min, max]`)
    if (a.scale && !['linear', 'log'].includes(a.scale)) fail(`${axis}.scale must be linear or log`)
    if (a.scale === 'log' && a.domain && a.domain[0] <= 0) fail(`${axis}.domain must be > 0 on a log scale`)
  }
  const tone = (t, at) => {
    if (t !== undefined && !CHART_TONES.has(t)) fail(`${at}: unknown tone "${t}" (use ${[...CHART_TONES].join(', ')})`)
  }

  if (spec.type === 'bar') {
    if (!Array.isArray(spec.bars) || spec.bars.length === 0) fail('bar chart needs bars: [{ label, value }]')
    spec.bars.forEach((b, i) => {
      if (typeof b.label !== 'string' || !isNum(b.value)) fail(`bars[${i}] needs a string label and a number value`)
      tone(b.tone, `bars[${i}]`)
    })
  } else {
    if (!Array.isArray(spec.series) || spec.series.length === 0) fail('line chart needs series')
    spec.series.forEach((s, i) => {
      if (typeof s.name !== 'string') fail(`series[${i}] needs a name`)
      if (!Array.isArray(s.points) || s.points.length < 2 || !s.points.every(isPair)) fail(`series "${s.name}" needs ≥2 [x, y] points`)
      tone(s.tone, `series "${s.name}"`)
    })
  }
  if (spec.type === 'bar' && (spec.annotations ?? []).some((a) => a.kind !== 'hline'))
    fail('bar charts only take hline annotations')
  const names = new Set((spec.series ?? []).map((s) => s.name))
  for (const [i, a] of (spec.annotations ?? []).entries()) {
    if (!CHART_ANNOTATIONS.has(a.kind)) fail(`annotations[${i}]: unknown kind "${a.kind}"`)
    tone(a.tone, `annotations[${i}]`)
    if (a.between) {
      if (!Array.isArray(a.between) || a.between.length !== 2 || !a.between.every((n) => names.has(n)))
        fail(`annotations[${i}].between must name two series (${[...names].join(', ')})`)
    }
    if ((a.kind === 'band' || a.kind === 'gap') && !a.between) fail(`annotations[${i}] (${a.kind}) needs between`)
    if ((a.kind === 'vline' || a.kind === 'gap') && !isNum(a.x)) fail(`annotations[${i}] (${a.kind}) needs x`)
    if (a.kind === 'hline' && !isNum(a.y)) fail(`annotations[${i}] (hline) needs y`)
    if (a.kind === 'point' && !(isNum(a.x) && isNum(a.y))) fail(`annotations[${i}] (point) needs x and y`)
    if (a.kind === 'region' && !(isNum(a.from) && isNum(a.to))) fail(`annotations[${i}] (region) needs from and to`)
  }
  return spec
}

/** Where the chart came from, for error messages; set by callers that know the file. */
let chartSource = 'vault'

function promoteChartFences($, body) {
  body.find('pre > code.language-chart').each((_, node) => {
    const code = $(node)
    let spec
    try {
      spec = parseYaml(code.text())
    } catch (err) {
      throw new Error(`chart in ${chartSource}: invalid YAML — ${err.message}`)
    }
    validateChart(spec, chartSource)
    const figure = $('<figure class="chart-fig"></figure>')
    figure.append($('<div class="vault-chart"></div>').attr('data-spec', JSON.stringify(spec)))
    if (spec.caption) figure.append($('<figcaption></figcaption>').text(spec.caption))
    code.parent().replaceWith(figure)
  })
}

/* ---------------- Networking (01-System Design/01-Networking) ---------------- */

const NETWORKING_DIR = '01-System Design/01-Networking'
const NETWORKING_ROUTE = '/system-design/networking'
const NETWORKING_CHAPTERS = {
  '01-mental-models': 'Mental models',
  '02-ip-packets-routing': 'IP, packets & routing',
  '03-tcp-udp': 'TCP & UDP',
  '04-dns': 'DNS',
  '05-tls': 'TLS',
  '06-http-versions': 'HTTP versions',
  '07-http-semantics': 'HTTP semantics',
  '08-realtime-streaming': 'Real-time & streaming',
  '09-webrtc': 'WebRTC',
  '10-api-protocols': 'API protocols',
  '11-proxies-load-balancers': 'Proxies & load balancers',
  '12-cloud-networking': 'Cloud networking',
  '13-kubernetes-networking': 'Kubernetes networking',
  '14-performance-reliability': 'Performance & reliability',
  '15-observability-debugging': 'Observability & debugging',
  '16-ai-networking': 'Networking for AI systems',
}

/**
 * RAG's evaluation folder is named `11-Evaluation (*****)`. Two wikilinks to it on one line pair
 * up those stars as emphasis and break the links, so stars in a link's target (never its alias,
 * which can hold code such as `except*`) are escaped first.
 */
const escapeRefStars = (md) =>
  md.replace(/\[\[([^\]|\n]*)(\|[^\]\n]*)?\]\]/g, (_, target, alias = '') => `[[${target.replace(/\*/g, '\\*')}${alias}]]`)

/** Pictures a note keeps beside it (`![…](assets/x.svg)`) are copied to `public/note-assets/<vault path>` and served from there. */
async function copyNoteImages($, body, noteDir) {
  const { mkdir: mk, copyFile } = await import('node:fs/promises')
  for (const node of body.find('img[src]').toArray()) {
    const src = $(node).attr('src') ?? ''
    if (/^[a-z]+:/i.test(src) || src.startsWith('/')) continue
    const from = path.join(VAULT, noteDir, decodeURIComponent(src))
    if (src.includes('diagrams/')) continue // a draw.io picture: `write` puts it inline
    // A URL-safe path: vault folders hold spaces, `&` and `(*****)`.
    const rel = path.relative(VAULT, from).split(path.sep).map((x) => x.replace(/[^\w.-]+/g, '-')).join('/')
    const dest = path.resolve(import.meta.dirname, '../public/note-assets', rel)
    await mk(path.dirname(dest), { recursive: true })
    await copyFile(from, dest)
    $(node).attr('src', `/note-assets/${rel}`)
  }
}

/** A vault series is one folder of chapters, each holding notes that share a header prefix. */
async function ingestNoteSeries({
  dir, chapters, route, header, prefix, mapHeader, chapterId = (d) => d, strictRefs = false, demote = false, extraResolve = () => null,
  // `chapterFiles[chapter]`: explicit file paths (relative to `dir`) instead of reading the chapter folder,
  // for a series whose notes no longer share one folder (the legacy LLD series after the Dec 2026 restructure).
  chapterFiles = {},
  // What separates the header from the title: `# Networking Topic: …` uses ': ', a design pager `# 04 — …` uses ' — '.
  sep = ': ',
  // Leave a note out of the site (design pagers that are still stubs).
  skip = () => false,
  // Keep the meta box's `Scope:` line as the note's first block (design pagers).
  keepScope = false,
  // Files named by a letter code instead of a number (`f08-…` FastAPI, `H1-…` React): the code is the sidebar label.
  codePrefix = false,
  // Normalise a filename before slug and order are read from it: `01_pods_resources.md` (Cloud) → `01-pods-resources.md`;
  // an unnumbered `Joins.md` (DB) gets its reading-order number from the section map.
  fileKey = (f) => f,
}) {
  const { readdir } = await import('node:fs/promises')
  const headerRe = new RegExp(`^# ${header}${sep}`)
  const stripRe = new RegExp(`^${header}${sep.replace(/\s+$/, '')}\\s*`, 'i')
  const parsed = []

  for (const [chapterDir, chapterTitle] of Object.entries(chapters)) {
    const abs = path.join(VAULT, dir, chapterDir)
    let paths
    if (chapterFiles[chapterDir]) {
      paths = [...chapterFiles[chapterDir]]
        .sort((a, b) => numericSort(path.basename(a), path.basename(b)))
        .map((f) => path.join(VAULT, dir, f))
    } else {
      try {
        paths = (await readdir(abs)).filter((f) => f.endsWith('.md') && f !== 'README.md').sort(numericSort).map((f) => path.join(abs, f))
      } catch {
        console.log(`  skipped ${chapterDir} (not present)`)
        continue
      }
    }

    for (const full of paths) {
      const rawFile = path.basename(full)
      const file = fileKey(rawFile)
      const raw = await readFile(full, 'utf8')
      // A chapter's `00-chapter-map.md` (concept map, reading order, decision tree) becomes the
      // chapter's first page, rendered and link-resolved like any note.
      if (mapHeader && file === '00-chapter-map.md' && raw.startsWith(`# ${mapHeader}: `)) {
        const $ = cheerio.load(marked.parse(linkMarkdownAliases(escapeRefStars(raw)), { gfm: true, mangle: false, headerIds: false }))
        const body = $('body')
        body.find('h1').first().remove()
        body.find('blockquote').first().remove()
        parsed.push({
          $, body, dir: chapterDir, chapterTitle,
          slug: `${chapterId(chapterDir).replace(/^\d+-/, '')}-map`, stem: '00-chapter-map', number: -1,
          title: `Chapter map: ${chapterTitle}`, tier: 'MAP', category: 'Concept map & reading order',
        })
        continue
      }
      // A `breadth.md` carries several notes at once; every other file carries exactly one.
      const split = raw.split(new RegExp(`(?=${headerRe.source})`, 'm')).filter((x) => headerRe.test(x))
      const notes = split.length > 0 ? split : []

      for (const md of notes) {
        chartSource = `${chapterDir}/${file}`
        const $ = cheerio.load(marked.parse(linkMarkdownAliases(escapeRefStars(md)), { gfm: true, mangle: false, headerIds: false }))
        const body = $('body')

        const title = text(body.find('h1').first()).replace(stripRe, '')
        body.find('h1').first().remove()

        const lead = body.find('blockquote').first()
        // A pager's meta box also holds its Scope line, which isn't metadata.
        const meta = parseDecisionMeta(keepScope ? text(lead).split(/Scope:/)[0] : text(lead))
        if (skip(meta)) continue
        const scope = keepScope ? (inner(lead).split('\n').find((l) => /<strong>Scope:<\/strong>/.test(l)) ?? '').replace(/<\/?p>/g, '').trim() : ''
        lead.remove()
        if (scope) body.prepend(`<blockquote><p>${scope}</p></blockquote>`)
        // Older templates put every section under a `#` heading; shift them so the page TOC sees them.
        if (demote) demoteHeadings($, body)

        // Order by the metadata's item number where there is one, else by the filename.
        const item = Number(/\(Item\s+(\d+)\)/.exec(meta.category ?? '')?.[1] ?? 0)
        // `04a-…` sorts after `04-…`: a letter suffix adds a tenth per letter (a = .1, b = .2).
        const fileNo = Number(/^(\d+)/.exec(file)?.[1] ?? 0) + ((/^\d+([a-z])-/.exec(file)?.[1]?.charCodeAt(0) ?? 96) - 96) / 10
        // A note's own file gives it a short, hand-chosen URL. A shared file (breadth.md) names
        // no single note, so those take the title — including when it currently holds just one.
        const shared = /^breadth\./.test(file)
        const slug = shared ? slugify(title) : agenticSlug(file)
        // A meta-line index (`Index 032a`) places shared-file entries too; same tenth-per-letter rule.
        const indexNo = meta.index ? Number(/^(\d+)/.exec(meta.index)[1]) + ((/^\d+([a-z])$/.exec(meta.index)?.[1]?.charCodeAt(0) ?? 96) - 96) / 10 : 0
        const { index: _index, ...metaFields } = meta
        // The label the sidebar shows before the title: the meta-line index, else the filename's number.
        const order = meta.index ?? (shared ? undefined : /^(\d+[a-z]?)-/.exec(file)?.[1] ?? (codePrefix ? /^([A-Za-z]{1,3}\d+[a-z]?)-/.exec(file)?.[1] : undefined))
        parsed.push({ $, body, dir: chapterDir, chapterTitle, slug, stem: rawFile.replace(/\.md$/, ''), number: item || indexNo || fileNo, order, title, ...metaFields })
      }
    }
  }

  // Two chapters can hold the same filename; the later one takes the chapter as a prefix so
  // every note keeps a stable, unique URL.
  const seen = new Set()
  for (const n of parsed) {
    if (seen.has(n.slug)) n.slug = `${chapterId(n.dir).replace(/^\d+-/, '')}-${n.slug}`
    seen.add(n.slug)
  }
  const dupes = parsed.map((n) => n.slug).filter((x, i, a) => a.indexOf(x) !== i)
  if (dupes.length > 0) throw new Error(`Duplicate ${prefix} slugs: ${[...new Set(dupes)].join(', ')}`)

  const published = new Set(parsed.map((n) => n.slug))
  const byFile = new Map(parsed.map((n) => [`${n.dir}/${n.number}`, n.slug]))
  // Exact file stems first: `04-…` and `04a-…` share a number, so the number alone can pick the wrong note.
  const byStem = new Map(parsed.map((n) => [`${n.dir}/${n.stem}`, n.slug]))
  // A stem that only one note in the series has resolves alone, wherever the link says it lives
  // (the legacy LLD notes now sit in topic `deep/` folders the series' chapter names don't match).
  const stemCount = new Map()
  for (const n of parsed) stemCount.set(n.stem, (stemCount.get(n.stem) ?? 0) + 1)
  const byLeaf = new Map(parsed.filter((n) => stemCount.get(n.stem) === 1).map((n) => [n.stem, n.slug]))
  const resolveNote = (ref, fromDir) => {
    const leaf = decodeURIComponent(ref.split('/').pop() ?? '').replace(/\.md$/, '').trim()
    // Folder names with capitals and spaces can't match the pattern below, so they're looked up.
    // In a strict series a folder outside it is another pillar, never a same-numbered note here.
    const parent = decodeURIComponent(ref.split('/').slice(-2, -1)[0] ?? '')
    // Chapter keys can be two folders deep (`04-hld/06-reliability` for design pagers).
    const parent2 = decodeURIComponent(ref.split('/').slice(-3, -1).join('/'))
    if (strictRefs && parent && !(parent in chapters) && !(parent2 in chapters)) return null
    const dir = (parent2 in chapters ? parent2 : parent in chapters ? parent : /(?:^|\/)(\d{2}-[a-z-]+)\/[^/]*$/.exec(ref)?.[1]) ?? fromDir
    const n = /^(\d+)[a-z]?-/.exec(leaf)
    const slug = byStem.get(`${dir}/${leaf}`) ?? byLeaf.get(leaf) ?? (n ? byFile.get(`${dir}/${Number(n[1])}`) : undefined)
    return slug && published.has(slug) ? slug : null
  }
  const out = []

  for (const note of parsed) {
    const { $, body } = note
    // Links to another note in this series become site routes; anything else flattens to text.
    body.find('a[href$=".md"]').each((_, node) => {
      const a = $(node)
      const href = a.attr('href') ?? ''
      const target = resolveNote(href, note.dir)
      const other = target ? null : extraResolve(href)
      if (target) a.attr('href', `${route}/${target}`)
      else if (other) a.attr('href', other)
    })
    await copyNoteImages($, body, path.join(dir, note.dir))
    rewriteLinks($, body)
    promoteMermaidFences($, body)
    // Wikilinks to a published note in this series (`[[03-iterators-…/15-generators…|generators]]`) become routes too.
    flattenVaultRefsWithin($, body, (target) => {
      const slug = resolveNote(target, note.dir)
      return slug ? `${route}/${slug}` : extraResolve(target)
    })

    const id = chapterId(note.dir)
    const chapter = out.find((c) => c.id === id) ?? { id, title: note.chapterTitle, notes: [] }
    if (!out.includes(chapter)) out.push(chapter)
    chapter.notes.push({
      slug: note.slug,
      stem: note.stem,
      number: note.number,
      order: note.order,
      title: note.title,
      category: note.category,
      relevance: note.relevance,
      tier: note.tier,
      priority: note.priority,
      status: note.status,
      created: note.created,
      section: id,
      sectionTitle: note.chapterTitle,
      headings: collectHeadings($, body),
      html: inner(body),
    })
  }

  for (const chapter of out) {
    chapter.notes.sort((a, b) => a.number - b.number)
    await write(`${prefix}-${chapter.id.replace(/^\d+-/, '')}.json`, chapter)
    console.log(`  parsed ${chapter.id} → ${chapter.notes.length} ${prefix} notes`)
  }
  return out
}

const ingestNetworking = () =>
  ingestNoteSeries({
    dir: NETWORKING_DIR,
    chapters: NETWORKING_CHAPTERS,
    route: NETWORKING_ROUTE,
    header: 'Networking Topic',
    prefix: 'networking',
    mapHeader: 'Chapter Map',
    extraResolve: (ref) => resolveSdDoc(ref),
  })

/* ---------------- Shared: shift headings down a level ---------------- */

/** `#` sections → `##`, `##` → `###` … (h6 stays), so a page with several top-level sections gets a TOC. */
function demoteHeadings($, body) {
  if (body.find('h1').length === 0) return
  for (let level = 5; level >= 1; level--) {
    body.find(`h${level}`).each((_, node) => {
      node.name = `h${level + 1}`
    })
  }
}

/* ---------------- System Design docs (LLD catalogue, HLD, distributed systems) ---------------- */

const SD_DIR = '01-System Design'
const SD_DOC_ROUTE = '/system-design/docs'
/** Stand-alone articles: one page each, grouped in the sidebar the way the vault folders are. */
const SD_DOCS = [
  // The design index: the restructure's maps (one concept, one home), read before the pagers.
  { slug: 'design-index', file: '00-Index/design_index_v1.md', group: '00 Design index', title: 'Design index v1', description: 'Every pager by folder, with its tier, priority and status, and where the deep tracks live.' },
  { slug: 'dedup-ledger', file: '00-Index/dedup-ledger.md', group: '00 Design index', title: 'Dedup ledger', description: 'Concepts that appeared in more than one place, and the one pager that owns each.' },
  { slug: 'architecture-pattern-catalogue', file: '00-Index/pattern-catalog.md', group: '00 Design index', title: 'Architecture pattern catalogue', description: 'Every resilience, communication, data, deployment and observability pattern → its owner pager.' },
  { slug: 'microservices-pattern-map', file: '00-Index/microservices-pattern-map.md', group: '00 Design index', title: 'Microservices pattern map', description: 'Split, data, communication, edge, deployment, reliability patterns → owner pager.' },
  // Legacy: the pre-restructure articles, kept at their old URLs. Files moved to deep/ and reference/ folders.
  { slug: 'lld-reference-index', file: '00-Index/reference/LLD-Interview-Reference-Index.md', group: 'Legacy (before Dec 2026)', subgroup: 'LLD', title: 'LLD reference index', description: 'Every LLD topic by section, tier and what a strong answer shows.' },
  { slug: 'pattern-catalogue', file: '02-lld/03-design-patterns/catalogue/README.md', group: 'Legacy (before Dec 2026)', subgroup: 'Pattern catalogue', title: 'Pattern catalogue index', description: 'The GoF and enterprise patterns at a glance, and how to pick one.' },
  { slug: 'pattern-decision-tree', file: '02-lld/03-design-patterns/catalogue/decision-tree.md', group: 'Legacy (before Dec 2026)', subgroup: 'Pattern catalogue', title: 'Pattern selection decision tree', description: 'From the problem in front of you to the pattern that fits it.' },
  { slug: 'creational-patterns', file: '02-lld/03-design-patterns/catalogue/creational.md', group: 'Legacy (before Dec 2026)', subgroup: 'Pattern catalogue', title: 'Creational patterns', description: 'Factory, builder, singleton, prototype: who creates objects, and how.' },
  { slug: 'structural-patterns', file: '02-lld/03-design-patterns/catalogue/structural.md', group: 'Legacy (before Dec 2026)', subgroup: 'Pattern catalogue', title: 'Structural patterns', description: 'Adapter, decorator, facade, proxy, composite: how objects fit together.' },
  { slug: 'behavioral-patterns', file: '02-lld/03-design-patterns/catalogue/behavioral.md', group: 'Legacy (before Dec 2026)', subgroup: 'Pattern catalogue', title: 'Behavioral patterns', description: 'Strategy, observer, state, command, chain: how objects share work.' },
  { slug: 'anti-patterns', file: '02-lld/03-design-patterns/catalogue/anti-patterns.md', group: 'Legacy (before Dec 2026)', subgroup: 'Pattern catalogue', title: 'Anti-patterns', description: 'When the pattern is the problem.' },
  { slug: 'industry-problem-playbook', file: '02-lld/03-design-patterns/catalogue/industry-problem-playbook.md', group: 'Legacy (before Dec 2026)', subgroup: 'Pattern catalogue', title: 'Industry problem → pattern playbook', description: 'Real product problems mapped to the patterns that solve them.' },
  { slug: 'hld-reference-index', file: '00-Index/reference/HLD-Interview-Reference-Index.md', group: 'Legacy (before Dec 2026)', subgroup: 'HLD', title: 'HLD reference index', description: 'Every HLD topic by section and tier, and where each is covered.' },
  { slug: 'core-concepts', file: '00-Index/reference/28-core-system-design-concepts.md', group: 'Legacy (before Dec 2026)', subgroup: 'HLD', title: '28 core system design concepts', description: 'The building blocks along a request’s path, and the failure each one prevents.' },
  { slug: 'bloom-filters-and-sketches', file: '04-hld/03-data-architecture/deep/29-bloom-filters-and-sketches.md', group: 'Legacy (before Dec 2026)', subgroup: 'HLD', title: 'Bloom filters & probabilistic sketches', description: 'Trading a small, bounded error for huge memory savings.' },
  { slug: 'dev-prod-parity', file: '04-hld/09-cloud-infra/deep/dev-prod-parity.md', group: 'Legacy (before Dec 2026)', subgroup: 'HLD', title: 'Dev/prod parity', description: 'Why it works locally but breaks in production.' },
  { slug: 'distributed-systems', file: '00-Index/reference/distributed-systems-index.md', group: 'Legacy (before Dec 2026)', subgroup: 'Distributed systems', title: 'Distributed systems index', description: 'Resilience, communication, data and operations across services.' },
  { slug: 'resilience-patterns', file: '00-Index/reference/resilience.md', group: 'Legacy (before Dec 2026)', subgroup: 'Distributed systems', title: 'Resilience patterns', description: 'Timeouts, retries, circuit breakers, bulkheads, rate limits.' },
  { slug: 'communication-patterns', file: '00-Index/reference/communication.md', group: 'Legacy (before Dec 2026)', subgroup: 'Distributed systems', title: 'Communication patterns', description: 'Sync vs async, API gateway, messaging, service discovery.' },
  { slug: 'data-patterns', file: '00-Index/reference/data.md', group: 'Legacy (before Dec 2026)', subgroup: 'Distributed systems', title: 'Data patterns', description: 'Database per service, sagas, outbox, CQRS, event sourcing.' },
  { slug: 'deployment-observability-patterns', file: '00-Index/reference/deployment-observability.md', group: 'Legacy (before Dec 2026)', subgroup: 'Distributed systems', title: 'Deployment & observability patterns', description: 'Rollouts, sidecars, tracing, health checks.' },
]

/** A link's file key: the last two path parts (`catalogue/README`), so two READMEs never collide. */
const sdKey = (ref) => {
  const parts = decodeURIComponent(ref.split('#')[0]).replace(/\.md$/, '').split('/').filter((x) => x && x !== '.' && x !== '..')
  return parts.slice(-2).join('/')
}
const SD_DOC_ROUTES = new Map(SD_DOCS.map((d) => [sdKey(d.file), `${SD_DOC_ROUTE}/${d.slug}`]))
/** Unique file stems also resolve alone (`[[resilience]]`); READMEs need their folder. */
const SD_DOC_STEMS = new Map(
  SD_DOCS.filter((d) => !d.file.endsWith('README.md')).map((d) => [sdKey(d.file).split('/').pop(), `${SD_DOC_ROUTE}/${d.slug}`]),
)
/** Filled once the LLD series is parsed, so docs can link to LLD notes too. */
const LLD_STEMS = new Map()
/** Filled once the design pagers are parsed: `folder/stem` (`06-reliability/02-resilience-patterns`) → route. */
const PAGER_KEYS = new Map()
function resolveSdDoc(ref) {
  if (!ref || /^[a-z]+:\/\//i.test(ref)) return null
  const key = sdKey(ref)
  const stem = key.split('/').pop()
  return SD_DOC_ROUTES.get(key) ?? PAGER_KEYS.get(key) ?? SD_DOC_STEMS.get(stem) ?? LLD_STEMS.get(stem) ?? null
}

/** The first `# 🗂️ Note Metadata` section is bookkeeping (dates, sources): drop it and what follows up to the next `#`. */
function dropMetadataSection($, body) {
  const first = body.children('h1').first()
  if (!/note metadata/i.test(text(first))) return
  let node = first.next()
  while (node.length && !node.is('h1')) {
    const next = node.next()
    node.remove()
    node = next
  }
  first.remove()
}

const ingestSdDocs = () => ingestDocList({ list: SD_DOCS, dir: SD_DIR, out: 'sd-docs.json', resolve: resolveSdDoc })

/**
 * Stand-alone articles from a list: one page each. `assets` copies images the docs embed (`![](x.svg)`)
 * into `public/<assets>/…` and points the `<img>` there.
 */
async function ingestDocList({ list, dir, out, resolve, assets }) {
  const { mkdir: mk, copyFile } = await import('node:fs/promises')
  const docs = []
  for (const d of list) {
    const md = await readFile(path.join(VAULT, dir, d.file), 'utf8')
    chartSource = d.file
    const $ = cheerio.load(marked.parse(linkMarkdownAliases(md), { gfm: true, mangle: false, headerIds: false }))
    const body = $('body')
    if (assets) {
      for (const node of body.find('img[src]').toArray()) {
        const src = $(node).attr('src') ?? ''
        if (/^[a-z]+:\/\//i.test(src) || src.startsWith('/') || src.includes('diagrams/')) continue
        const rel = path.posix.normalize(path.posix.join(path.posix.dirname(d.file), decodeURIComponent(src)))
        const dest = path.resolve(import.meta.dirname, '../public', assets, rel)
        await mk(path.dirname(dest), { recursive: true })
        await copyFile(path.join(VAULT, dir, rel), dest)
        $(node).attr('src', `/${assets}/${rel.split('/').map(encodeURIComponent).join('/')}`)
      }
    }
    dropMetadataSection($, body)
    body.find('h1').first().remove()

    // Relative links (`README.md`, `./catalogue/behavioral.md`) resolve against this file's own folder.
    const here = path.posix.dirname(d.file)
    const resolveHref = (root) =>
      root.find('a[href$=".md"], a[href*=".md#"]').each((_, node) => {
        const a = $(node)
        const href = a.attr('href') ?? ''
        const target = /^[a-z]+:\/\//i.test(href) ? null : (resolve(path.posix.normalize(path.posix.join(here, href))) ?? resolve(href))
        if (target) a.attr('href', target)
      })

    // The opening blockquote(s) carry dates and scope: shown as the meta box.
    const meta = []
    while (body.children().first().is('blockquote')) {
      const lead = body.children().first()
      resolveHref(lead)
      flattenVaultRefsWithin($, lead, resolveSdDoc)
      rewriteLinks($, lead)
      meta.push(...lead.find('p').toArray().flatMap((p) => inner($(p)).split('\n')).map((l) => l.trim()).filter(Boolean))
      lead.remove()
    }
    while (body.children().first().is('hr')) body.children().first().remove()

    demoteHeadings($, body)
    resolveHref(body)
    promoteMermaidFences($, body)
    flattenVaultRefsWithin($, body, resolveSdDoc)
    rewriteLinks($, body)
    const headings = collectHeadings($, body)
    docs.push({ slug: d.slug, title: d.title, description: d.description, group: d.group, subgroup: d.subgroup, meta, headings, html: inner(body) })
    console.log(`  parsed ${d.file} (${headings.length} headings)`)
  }
  await write(out, { docs })
  return docs
}

/* ---------------- Projects: Utkarsh, the AI interviewer (16-projects) ---------------- */

const PROJECT_DIR = '16-projects'
const PROJECT_ROUTE = '/projects/utkarsh'
const U = '01-utkarsh-interviewer/'
const AI = `${U}ADR/Agentic Interview/`
const VP = `${U}ADR/voice_pipeline/`
const IP = `${U}interview_prep/`
const PLAN = `${U}Implementation Plan/`
/** Reading order (START_HERE.md): the system in words, the agent graph, the voice pipeline, how to say it, the decisions. */
const PROJECT_DOCS = [
  ['start-here', `${U}START_HERE.md`, '00 Start here', 'Start here', 'The order to revise the interviewer in, and what is still to write.'],
  ['understanding-utkarsh', `${U}UNDERSTANDING_UTKARSH.md`, '00 Start here', 'Understanding Utkarsh', 'The whole system in plain words before any diagram.'],
  ['flow-walkthroughs', `${U}FLOW_WALKTHROUGHS.md`, '00 Start here', 'Flow walkthroughs', 'One mechanism at a time, traced through the system.'],
  ['architecture', `${U}utkarsh_architecture.md`, '00 Start here', 'Architecture (the ADD)', 'The parent design: latency tiers, agent roster, one artifact with two modes.'],
  ['getting-started', `${U}GETTING_STARTED.md`, '00 Start here', 'Repo map', 'A one-screen map of the documentation.'],
  ['multi-agent-graph', `${AI}multi_agent_graph.md`, '01 Agent graph', 'Multi-agent graph (as built)', 'Every agent as a node, every interaction as an edge: T0, T1, T2, Chair’s rules, invariants.'],
  ['agent-graph-lessons', `${IP}09-agent-graph-lessons.md`, '01 Agent graph', 'Agent graph, node by node (8 lessons)', 'Each node and tier read from the code: intent guard, Chair, respond, T1, T2, PREP, invariants, voice pipeline.'],
  ['langgraph-orchestration', `${AI}langgraph_orchestration.md`, '01 Agent graph', 'LangGraph orchestration', 'The roster as three LangGraph graphs, one per latency tier.'],
  ['interview-round', `${AI}interview_round.md`, '01 Agent graph', 'The interview round', 'What is planned, asked and reviewed; the session_questions ledger.'],
  ['jd-question-tree', `${AI}jd_question_tree.md`, '01 Agent graph', 'JD question tree', 'A job description as rounds of main questions and follow-ups.'],
  ['rubric-compiler', `${AI}rubric_compiler.md`, '01 Agent graph', 'Rubric compiler', 'Job description → expected questions → mock interview.'],
  ['jobs-jd-parsing', `${AI}jobs_jd_parsing.md`, '01 Agent graph', 'JD parsing and the question bank', 'The parsing agent, its judge and the weighted question bank.'],
  ['harness-and-loop', `${AI}harness_and_loop_engineering.md`, '01 Agent graph', 'Harness & loop engineering', 'How the loop is run, evaluated and hardened.'],
  ['agentic-interview-minimal', `${AI}index.md`, '01 Agent graph', 'Agentic interview: minimal loop', 'The smallest agent loop that still behaves like an interview.'],
  ['voice-as-built', `${VP}as_built.md`, '02 Voice pipeline', 'Voice pipeline as built', 'The 12-stage signal path, measured latency, and the enterprise target.'],
  ['voice-pipeline-index', `${VP}index.md`, '02 Voice pipeline', 'Voice pipeline reading index', 'The voice docs and curated external reading.'],
  ['voice-pipeline-design', `${VP}voice_pipeline_design.md`, '02 Voice pipeline', 'Voice pipeline design (v0.2)', 'Echo, STT vocabulary, turn detection, TTS adapter, degradation.'],
  ['voice-capacity', `${VP}voice_pipeline_capacity.md`, '02 Voice pipeline', 'Latency budget & scale model', 'The per-stage budget and the 500 / 1,000 concurrent model.'],
  ['scaling-1k', `${VP}scaling_1k.md`, '02 Voice pipeline', 'Scaling to 500 / 1,000', 'Control plane, SFU, one worker per interview, the real ceiling.'],
  ['voice-quality-goldens', `${VP}voice_quality_goldens.md`, '02 Voice pipeline', 'Voice quality goldens', 'How STT and TTS are measured, gated and improved.'],
  ['transcript-quality', `${VP}transcript_quality.md`, '02 Voice pipeline', 'Transcript quality', 'Why transcripts lose words, and what each layer does about it.'],
  ['voice-hld-status', `${VP}voice_pipeline_hld_STATUS.md`, '02 Voice pipeline', 'Voice HLD status', 'What is final in the HLD and what is open.'],
  ['livekit-decision', `${U}ADR/media_transport/livekit_decision.md`, '02 Voice pipeline', 'LiveKit over hand-rolled WebRTC', 'The transport decision and the LangGraph seam.'],
  ['prep-readme', `${IP}README.md`, '03 Explaining the voice pipeline', 'How to use these explainers', 'The voice ideas as you would say them out loud.'],
  ['prep-stt', `${IP}01-stt.md`, '03 Explaining the voice pipeline', 'Speech-to-text', 'Streaming ASR, interim results, keyterms.'],
  ['prep-tts', `${IP}02-tts.md`, '03 Explaining the voice pipeline', 'Text-to-speech', 'Streaming synthesis and time to first audio.'],
  ['prep-vad', `${IP}03-vad-turn-detection.md`, '03 Explaining the voice pipeline', 'VAD & turn detection', 'Endpointing: when the candidate has finished.'],
  ['prep-barge-in', `${IP}04-barge-in.md`, '03 Explaining the voice pipeline', 'Barge-in', 'Interruptions and what counts as asked.'],
  ['prep-echo', `${IP}05-echo-cancellation.md`, '03 Explaining the voice pipeline', 'Echo cancellation', 'AEC and the echo guard.'],
  ['prep-transport', `${IP}06-transport.md`, '03 Explaining the voice pipeline', 'Transport', 'WebRTC, SFU, TURN.'],
  ['prep-backchannel', `${IP}07-backchannel-overlap.md`, '03 Explaining the voice pipeline', 'Backchannel & overlap', 'Overlapping speech and listener cues.'],
  ['prep-key-terms', `${IP}08-key-terms.md`, '03 Explaining the voice pipeline', 'Key terms, said briefly', 'The vocabulary with our numbers.'],
  ['adr-index', `${U}ADR/README.md`, '04 Decisions & data', 'ADR index & gap register', 'Every design doc, and what was missing before it could be built.'],
  ['decision-rationale', `${U}ADR/decision_rationale.md`, '04 Decisions & data', 'Decision rationale', 'Why each decision holds, and where the answer is weak.'],
  ['runtime-topology', `${U}ADR/runtime_topology.md`, '04 Decisions & data', 'Runtime topology', 'Repo split and the three runtime shapes.'],
  ['rubric-schema', `${U}ADR/rubric_and_scorecard_schema.md`, '04 Decisions & data', 'Rubric & scorecard schema', 'CompetencyMatrix, weights, anchors, the rubric table.'],
  ['schema', `${U}ADR/Data/schema.md`, '04 Decisions & data', 'Database schema', 'Every table (Supabase Postgres).'],
  ['lld', `${U}ADR/LLD/lld.md`, '04 Decisions & data', 'Low-level design', 'Classes, entities and the patterns behind them.'],
  ['evals-and-security', `${U}ADR/evals_and_security/evals_and_security.md`, '04 Decisions & data', 'Evals & security', 'The evals map and the threat model T1–T10.'],
  ['plan', `${PLAN}README.md`, '05 Implementation plan', 'Implementation plan', 'The phases and what each proves.'],
  ...['phase-0-foundations', 'phase-1-hot-path', 'phase-2-scoring-and-eval', 'phase-3-durability', 'phase-4-adaptive-loop', 'phase-5-coverage-planning', 'phase-6-integrity-compliance'].map((f, i) => [
    f, `${PLAN}${f}.md`, '05 Implementation plan', `Phase ${i}`, 'A phase of the build plan.',
  ]),
  ['components', `${PLAN}components/README.md`, '05 Implementation plan', 'Component build guides', 'Client, control plane, agent worker, gateway.'],
  ...['client-livekit-react', 'fastapi-control-plane', 'livekit-agents-worker', 'spring-graphql-gateway'].map((f) => [
    `build-${f}`, `${PLAN}components/${f}.md`, '05 Implementation plan', `Build guide: ${f.replace(/-/g, ' ')}`, 'A component build guide.',
  ]),
  ['calling-agent', '02-calling-agent/README.md', '06 Calling agent', 'Calling agent (in progress)', 'Reserved for the outbound calling agent.'],
].map(([slug, file, group, title, description]) => ({ slug, file, group, title, description }))

const PROJECT_ROUTES = new Map(PROJECT_DOCS.map((d) => [d.file.replace(/\.md$/, ''), `${PROJECT_ROUTE}/${d.slug}`]))
/** A link inside the project docs: relative (`../voice_pipeline/as_built.md`) or a vault wikilink (`16-projects/01-…`). */
function resolveProjectDoc(ref) {
  if (!ref || /^[a-z]+:\/\//i.test(ref)) return null
  const clean = decodeURIComponent(ref.split('#')[0]).replace(/\.md$/, '').replace(/^\/?16-projects\//, '')
  if (PROJECT_ROUTES.has(clean)) return PROJECT_ROUTES.get(clean)
  for (const [file, route] of PROJECT_ROUTES) if (file.endsWith('/' + clean) || clean.endsWith('/' + file)) return route
  return null
}
const ingestProjectDocs = () =>
  ingestDocList({ list: PROJECT_DOCS, dir: PROJECT_DIR, out: 'project-docs.json', resolve: resolveProjectDoc, assets: 'projects-assets' })

/* ---------------- Legacy LLD series (pre-Dec 2026 chapters) ---------------- */

// The design notes were restructured on 15 Dec 2026 ("one concept, one home"): the LLD items now sit in
// `deep/` folders under the topic that owns them, and the old chapter maps are in `_archive/`. The site keeps
// the old series, at its old URLs, as the Legacy group; each chapter lists its files at their new paths.
const LLD_DIR = '01-System Design'
const LLD_ROUTE = '/system-design/lld'
const LLD_CHAPTERS = {
  '01-foundations': 'Foundations',
  '01-requirements-and-scoping': 'Requirements & scoping',
  '02-oo-design-principles': 'OO design principles',
  '03-design-patterns': 'Design patterns',
  '04-concurrency-in-lld': 'Concurrency in LLD',
  '05-modeling-craft': 'Modeling craft',
}
const LLD_LEGACY_FILES = {
  '01-foundations': [
    '_archive/02-lld/01-foundations/00-chapter-map.md',
    '02-lld/02-oop/deep/01-oop-four-pillars.md',
    '02-lld/01-principles/deep/02-solid-principles.md',
    '02-lld/01-principles/deep/03-dry-kiss-yagni.md',
    '02-lld/03-design-patterns/deep/04-pattern-selector.md',
  ],
  '01-requirements-and-scoping': [
    '_archive/02-lld/01-requirements-and-scoping/00-chapter-map.md',
    '07-case-studies/lld/approach/01-functional-vs-nonfunctional-split.md',
    '07-case-studies/lld/approach/02-deliberate-scope-cuts.md',
    '07-case-studies/lld/approach/03-nouns-to-classes-verbs-to-methods.md',
    '07-case-studies/lld/approach/04-api-first-sketch.md',
    '07-case-studies/lld/approach/05-in-memory-first-rule.md',
  ],
  '02-oo-design-principles': [
    '_archive/02-lld/02-oo-design-principles/00-chapter-map.md',
    '02-lld/01-principles/deep/06-solid-with-a-violation-each.md',
    '02-lld/01-principles/deep/07-open-closed-as-the-scoring-rubric.md',
    '02-lld/02-oop/deep/08-composition-over-inheritance.md',
    '02-lld/01-principles/deep/09-law-of-demeter-tell-dont-ask.md',
    '02-lld/01-principles/deep/10-encapsulation-of-invariants.md',
    '02-lld/08-code-smells-refactoring/deep/11-anemic-domain-model.md',
    '02-lld/01-principles/deep/12-interface-segregation-for-extension-points.md',
    '02-lld/02-oop/deep/13-constructor-dependency-injection.md',
  ],
  '03-design-patterns': [
    '_archive/02-lld/03-design-patterns/00-chapter-map.md',
    '02-lld/03-design-patterns/deep/14-strategy.md',
    '02-lld/03-design-patterns/deep/15-factory-and-abstract-factory.md',
    '02-lld/03-design-patterns/deep/16-singleton-done-correctly.md',
    '02-lld/03-design-patterns/deep/17-observer-pub-sub.md',
    '02-lld/03-design-patterns/deep/18-state.md',
    '02-lld/03-design-patterns/deep/19-command.md',
    '02-lld/03-design-patterns/deep/20-decorator.md',
    '02-lld/03-design-patterns/deep/21-builder.md',
    '02-lld/03-design-patterns/deep/22-template-method.md',
    '02-lld/03-design-patterns/deep/23-chain-of-responsibility.md',
    '02-lld/03-design-patterns/deep/24-adapter-and-facade.md',
    '02-lld/03-design-patterns/deep/25-repository-and-unit-of-work.md',
    '02-lld/03-design-patterns/deep/26-pattern-overuse.md',
  ],
  '04-concurrency-in-lld': [
    '_archive/02-lld/04-concurrency-in-lld/00-chapter-map.md',
    '02-lld/04-concurrency/deep/27-identify-the-contended-resource.md',
    '02-lld/04-concurrency/deep/28-optimistic-vs-pessimistic-locking.md',
    '02-lld/04-concurrency/deep/29-lock-granularity.md',
    '02-lld/04-concurrency/deep/30-concurrenthashmap-atomics.md',
    '02-lld/04-concurrency/deep/31-deadlock-avoidance-by-lock-ordering.md',
    '03-boundaries/03-api-contracts/deep/32-idempotency-keys.md',
    '02-lld/04-concurrency/deep/33-reservation-with-ttl-hold-then-confirm.md',
    '02-lld/04-concurrency/deep/34-background-schedulers.md',
  ],
  '05-modeling-craft': [
    '_archive/02-lld/05-modeling-craft/00-chapter-map.md',
    '02-lld/02-oop/deep/35-enum-with-behavior.md',
    '02-lld/02-oop/deep/36-value-objects-vs-entities.md',
    '02-lld/02-oop/deep/37-never-use-double-for-money.md',
    '02-lld/05-testability/deep/38-time-as-an-injected-dependency.md',
    '02-lld/06-error-handling/deep/39-null-handling-and-validation-placement.md',
    '02-lld/06-error-handling/deep/40-custom-exceptions-for-domain-failures.md',
    '02-lld/05-testability/deep/41-testability-and-a-couple-of-tests.md',
    '09-communication/deep/42-uml-you-actually-need.md',
  ],
}

async function ingestLld() {
  const out = await ingestNoteSeries({
    dir: LLD_DIR,
    chapters: LLD_CHAPTERS,
    chapterFiles: LLD_LEGACY_FILES,
    route: LLD_ROUTE,
    header: '(?:LLD Item \\d+|LLD Foundations)',
    prefix: 'lld',
    mapHeader: 'Chapter Map',
    // Two old chapters start `01-`; foundations reads first, so it takes 00 on the site.
    chapterId: (d) => (d === '01-foundations' ? '00-foundations' : d),
    demote: true,
    extraResolve: (ref) => resolveSdDoc(ref),
  })
  return out
}

/* ---------------- Design pagers (restructure v1, 15 Dec 2026) ---------------- */

// One chapter per topic folder; only pagers past `draft` are published (stubs stay in the vault).
const PAGER_DIR = '01-System Design'
const PAGER_ROUTE = '/system-design/pagers'
const PAGER_ROOTS = {
  '02-lld': 'LLD',
  '03-boundaries': 'Boundaries',
  '04-hld': 'HLD',
  '05-security': 'Security',
  '09-communication': 'Communication',
}

async function pagerChapters() {
  const { readdir } = await import('node:fs/promises')
  const chapters = {}
  const files = {}
  const title = (d) => d.replace(/^\d+-/, '').replace(/-/g, ' ').replace(/\b(lld|hld|ai|ddd)\b/gi, (m) => m.toUpperCase()).replace(/^./, (c) => c.toUpperCase())
  for (const root of Object.keys(PAGER_ROOTS)) {
    const entries = await readdir(path.join(VAULT, PAGER_DIR, root), { withFileTypes: true })
    const flat = entries.filter((e) => e.isFile() && /^\d\d-.+\.md$/.test(e.name)).map((e) => e.name)
    if (flat.length) {
      chapters[root] = PAGER_ROOTS[root]
      files[root] = flat.map((f) => `${root}/${f}`)
    }
    for (const d of entries.filter((e) => e.isDirectory() && /^\d\d-/.test(e.name)).map((e) => e.name).sort()) {
      const pagers = (await readdir(path.join(VAULT, PAGER_DIR, root, d))).filter((f) => /^\d\d-.+\.md$/.test(f))
      if (!pagers.length) continue
      chapters[`${root}/${d}`] = title(d)
      files[`${root}/${d}`] = pagers.map((f) => `${root}/${d}/${f}`)
    }
  }
  return { chapters, files }
}

async function ingestPagers() {
  const { chapters, files } = await pagerChapters()
  const out = await ingestNoteSeries({
    dir: PAGER_DIR,
    chapters,
    chapterFiles: files,
    route: PAGER_ROUTE,
    header: '\\d\\d',
    sep: ' — ',
    prefix: 'pager',
    chapterId: (d) => d.replace('/', '-'),
    skip: (meta) => !meta.status || meta.status === 'draft',
    keepScope: true,
    extraResolve: (ref) => resolveSdDoc(ref),
  })
  for (const ch of out) for (const n of ch.notes) PAGER_KEYS.set(`${ch.id.replace(/^\d+-[a-z]+-/, '')}/${n.stem}`, `${PAGER_ROUTE}/${n.slug}`)
  return out
}

/* ---------------- Voice AI (01-System Design/08-voice-system) ---------------- */

const VOICE_DIR = '01-System Design/08-voice-system'
const VOICE_ROUTE = '/system-design/voice'
const VOICE_CHAPTERS = {
  '01-foundations': 'Foundations',
  '02-media-transport': 'Media & transport',
  '03-audio-cleanup': 'Audio cleanup',
  '04-listening': 'Listening',
  '05-turn-taking': 'Turn-taking',
  '06-thinking': 'Thinking',
  '07-speaking': 'Speaking',
  '08-agent-runtime': 'Agent runtime',
  '09-production': 'Production',
}

const ingestVoice = () =>
  ingestNoteSeries({
    dir: VOICE_DIR,
    chapters: VOICE_CHAPTERS,
    route: VOICE_ROUTE,
    header: 'Voice Topic',
    prefix: 'voice',
    mapHeader: 'Chapter Map',
  })

/* ---------------- Python (07-python) ---------------- */

const PYTHON_DIR = '07-python'
const PYTHON_ROUTE = '/python'
const PYTHON_CHAPTERS = {
  '01-data-model-object-semantics': 'Data model & object semantics',
  '02-functions-scope-closures': 'Functions, scope & closures',
  '03-iterators-generators-comprehensions': 'Iterators, generators & comprehensions',
  '04-cpython-object-internals': 'CPython object internals',
  '05-memory-management-gc': 'Memory management & GC',
  '06-concurrency-gil': 'Concurrency & the GIL',
  '07-async-io': 'Async I/O',
  '08-typing-interfaces': 'Typing & interfaces',
  '09-idiomatic-structural': 'Idiomatic & structural',
  '10-performance-profiling': 'Performance & profiling',
  '11-packaging-environments-tooling': 'Packaging, environments & tooling',
  '12-stdlib-systems': 'Stdlib & systems',
  '13-production-services': 'Production services',
  '14-applied-adjacent': 'Applied & adjacent',
  '15-oop-design': 'OOP design',
}

const ingestPython = () =>
  ingestNoteSeries({
    dir: PYTHON_DIR,
    chapters: PYTHON_CHAPTERS,
    route: PYTHON_ROUTE,
    header: 'Python Topic',
    prefix: 'python',
    mapHeader: 'Chapter Map',
  })

/* ---------------- Prompt engineering (05-AI-ML/08-Prompt-engineering) ---------------- */

const PROMPT_DIR = '05-AI-ML/08-Prompt-engineering'
const PROMPT_ROUTE = '/ai-ml/prompt-engineering'
const PROMPT_CHAPTERS = {
  '01-Foundations & Mental Model': 'Foundations & mental model',
  '02-Core Prompt Anatomy & Techniques': 'Core prompt anatomy & techniques',
  '03-Reasoning & Decomposition Prompting': 'Reasoning & decomposition',
  '04-Structured Output & Control': 'Structured output & control',
  '05-Context Engineering': 'Context engineering',
  '06-System Prompts & Agent Instructions': 'System prompts & agent instructions',
  '07-Automatic Prompt Optimization': 'Automatic prompt optimization',
  '08-Evaluation & Testing Prompts': 'Evaluation & testing prompts',
  '09-Prompt Ops': 'Prompt ops',
  '10-Safety, Security & Adversarial Prompting': 'Safety, security & adversarial prompting',
  '11-Modality & Model-Specific Prompting': 'Modality & model-specific prompting',
  '12-Production Prompt Systems': 'Production prompt systems',
}

const ingestPrompt = (extraResolve) =>
  ingestNoteSeries({
    dir: PROMPT_DIR,
    chapters: PROMPT_CHAPTERS,
    route: PROMPT_ROUTE,
    header: 'AI Topic',
    prefix: 'prompt',
    mapHeader: 'Chapter Map',
    chapterId: slugify, // these folders hold capitals, spaces and `&`, which don't belong in a URL or a file name
    strictRefs: true,
    extraResolve,
  })

/* ---------------- LLM production (05-AI-ML/05-LLM-Production) ---------------- */

const LLM_DIR = '05-AI-ML/05-LLM-Production'
const LLM_ROUTE = '/ai-ml/llm-production'
const LLM_CHAPTERS = {
  '01-Foundations & Architecture': 'Foundations & architecture',
  '02-Scaling-Emergence& Model Families': 'Scaling, emergence & model families',
  '03-Pretraining': 'Pretraining',
  '04-Post-Training& Alignment': 'Post-training & alignment',
  '05-Parameter-Efficient fine-tuning': 'Parameter-efficient fine-tuning',
  '06-Inference & Decoding': 'Inference & decoding',
  '07-Efficient Inference & Serving (core)': 'Efficient inference & serving',
  '08-Long Context & Memory': 'Long context & memory',
  '09-Prompting & In-context Learning': 'Prompting & in-context learning',
  '11-Hallucination, Safety & Guardrails': 'Hallucination, safety & guardrails',
  '12-LLMops & Production Systems (architect lens)': 'LLMOps & production systems',
}

const ingestLlm = (extraResolve) =>
  ingestNoteSeries({
    dir: LLM_DIR,
    chapters: LLM_CHAPTERS,
    route: LLM_ROUTE,
    header: 'AI Topic',
    prefix: 'llm',
    mapHeader: 'Chapter Map',
    chapterId: slugify,
    strictRefs: true,
    extraResolve,
  })

/* ---------------- LLM evals (05-AI-ML/09-LLM-Evals; template evals_notes_prompt_v1) ---------------- */

// LLM-Production's 10-Evaluation and 13-Evals-Practice moved here on 20 Dec 2026.
const EVALS_DIR = '05-AI-ML/09-LLM-Evals'
const EVALS_ROUTE = '/ai-ml/llm-evals'
const EVALS_CHAPTERS = {
  '01-Foundations': 'Foundations',
  '02-Methods & Graders': 'Methods & graders',
  '03-Model Evals & Benchmarks': 'Model evals & benchmarks',
  '04-Application & RAG Evals': 'Application & RAG evals',
  '05-Safety & Operational Evals': 'Safety & operational evals',
  '06-Regression & Statistics': 'Regression & statistics',
  '07-Online Evals & Production': 'Online evals & production',
  '08-Agents & Harness': 'Agents & harness',
}

const ingestEvals = (extraResolve) =>
  ingestNoteSeries({
    dir: EVALS_DIR,
    chapters: EVALS_CHAPTERS,
    route: EVALS_ROUTE,
    header: 'AI Topic',
    prefix: 'evals',
    mapHeader: 'Chapter Map',
    chapterId: slugify,
    strictRefs: true,
    extraResolve,
  })

/* ---------------- RAG (05-AI-ML/04-RAG; template rag_notes_prompt_v1) ---------------- */

const RAG_DIR = '05-AI-ML/04-RAG'
const RAG_ROUTE = '/ai-ml/rag'
const RAG_CHAPTERS = {
  '01-foundations': 'Foundations',
  '02- Ingestion & Parsing': 'Ingestion & parsing',
  '03-Chunking': 'Chunking',
  '04-Embeddings': 'Embeddings',
  '05-Vector Stores & Indexing (architect core)': 'Vector stores & indexing',
  '06-Retrieval': 'Retrieval',
  '07-Query Transformation & Routing': 'Query transformation & routing',
  '08-Reranking & Post-Retrieval': 'Reranking & post-retrieval',
  '09-Generation & Augmentation': 'Generation & augmentation',
  '10-Advanced & Modular RAG Patterns': 'Advanced & modular RAG patterns',
  '11-Evaluation (*****)': 'Evaluation',
  '12-Production RAG Systems (arch lens)': 'Production RAG systems',
}

const ingestRag = (extraResolve) =>
  ingestNoteSeries({
    dir: RAG_DIR,
    chapters: RAG_CHAPTERS,
    route: RAG_ROUTE,
    header: 'AI Topic',
    prefix: 'rag',
    mapHeader: 'Chapter Map',
    chapterId: slugify,
    strictRefs: true,
    extraResolve,
  })

/* ---------------- ML and DL (05-AI-ML/01-ML, 02-DL; template ml_dl_notes_prompt_v1) ---------------- */

const ML_DIR = '05-AI-ML/01-ML'
const ML_ROUTE = '/ai-ml/machine-learning'
const ML_CHAPTERS = {
  '01-Foundations': 'Foundations',
  '02-Data Handling & EDA': 'Data handling & EDA',
  '03-Feature-engineering': 'Feature engineering',
  '04-Missing Data & Outliers': 'Missing data & outliers',
  '05-Dimensionality Reduction': 'Dimensionality reduction',
  '06-Regression Models': 'Regression models',
  '07-Loss Functions': 'Loss functions',
  '08-Classification Models': 'Classification models',
  '09-Ensemble Methods': 'Ensemble methods',
  '10-Unsupervised Learning': 'Unsupervised learning',
  '11-Model Selection, Validation & Tuning': 'Model selection, validation & tuning',
  '12-Interpretability & Responsible ML': 'Interpretability & responsible ML',
  '13-Time Series': 'Time series',
  '14-Recommender Systems (Classical)': 'Recommender systems (classical)',
  '15-System & Architecture': 'System & architecture',
}

const ingestMl = (extraResolve) =>
  ingestNoteSeries({
    dir: ML_DIR,
    chapters: ML_CHAPTERS,
    route: ML_ROUTE,
    header: 'AI Topic',
    prefix: 'ml',
    mapHeader: 'Chapter Map',
    chapterId: slugify,
    strictRefs: true,
    extraResolve,
  })

const DL_DIR = '05-AI-ML/02-DL'
const DL_ROUTE = '/ai-ml/deep-learning'
const DL_CHAPTERS = {
  '01-Foundations': 'Foundations',
  '02-why transformers won': 'Why transformers won',
  '03-Transformer Architecture Core': 'Transformer architecture core',
  '04-Modern transformer variants': 'Modern transformer variants',
  '05-Training Mechanics that make transformers work': 'Training mechanics that make transformers work',
  '06-Training at scale': 'Training at scale',
  '07-Inference Optimization': 'Inference optimization',
  '08-AI systems & serving Architecture': 'AI systems & serving architecture',
  '09-diagnostics & engineering Judgement': 'Diagnostics & engineering judgement',
  '10-Adjacent coverage': 'Adjacent coverage',
}

const ingestDl = (extraResolve) =>
  ingestNoteSeries({
    dir: DL_DIR,
    chapters: DL_CHAPTERS,
    route: DL_ROUTE,
    header: 'AI Topic',
    prefix: 'dl',
    mapHeader: 'Chapter Map',
    chapterId: slugify,
    strictRefs: true,
    extraResolve,
  })

/* ---------------- Agentic AI (05-AI-ML/03-Agentic-AI; template agentic_notes_prompt_v1) ---------------- */

// Files are `agents-*.json`: `agentic-*.json` belongs to the design decisions in 06-ai-systems.
const AGENTS_DIR = '05-AI-ML/03-Agentic-AI'
const AGENTS_ROUTE = '/ai-ml/agentic-ai'
const AGENTS_CHAPTERS = {
  '01-Foundations': 'Foundations',
  '02-Reasoning-planning': 'Reasoning & planning',
  '03-Tool use-Function calling': 'Tool use & function calling',
  '04-Protocols&-Interoperability': 'Protocols & interoperability',
  '05-Memory': 'Memory',
  '06-Multi-Agent Systems': 'Multi-agent systems',
  '07-Frameworks & Orchestration': 'Frameworks & orchestration',
  '08-Agentic RAG & Knowledge': 'Agentic RAG & knowledge',
  '09-Evaluation & Observability': 'Evaluation & observability',
  '10-Safety, Security & Guardrails': 'Safety, security & guardrails',
  '11-Production Agentic Systems (architect lens)': 'Production agentic systems',
  '12-Applied & Domain Patterns': 'Applied & domain patterns',
  '13-Agent Platforms & Runtime Architecture': 'Agent platforms & runtime architecture',
}

const ingestAgents = (extraResolve) =>
  ingestNoteSeries({
    dir: AGENTS_DIR,
    chapters: AGENTS_CHAPTERS,
    route: AGENTS_ROUTE,
    header: 'AI Topic',
    prefix: 'agents',
    mapHeader: 'Chapter Map',
    chapterId: slugify,
    strictRefs: true,
    extraResolve,
  })

/* ---------------- Classical NLP (05-AI-ML/06-NLP-Classical; template nlp_notes_prompt_v1) ---------------- */

const NLP_DIR = '05-AI-ML/06-NLP-Classical'
const NLP_ROUTE = '/ai-ml/nlp-classical'
const NLP_CHAPTERS = {
  '01-Foundations': 'Foundations',
  '02-Preprocessing': 'Preprocessing',
  '03-Representation': 'Representation',
  '04-Embeddings': 'Embeddings',
  '05-Language-Modeling': 'Language modeling',
  '06-Sequence-Models': 'Sequence models',
  '07-Sequence-Labeling': 'Sequence labeling',
  '08-Syntax-Semantics': 'Syntax & semantics',
  '09-Applied-Tasks': 'Applied tasks',
  '10-Topic-Modeling': 'Topic modeling',
  '11-Information-Retrieval-Search': 'Information retrieval & search',
  '12-Evaluation-Metrics': 'Evaluation metrics',
  '13-Production-Multilingual-NLP': 'Production & multilingual NLP',
  '14-System-Architecture-Lens': 'System architecture lens',
}

const ingestNlp = (extraResolve) =>
  ingestNoteSeries({
    dir: NLP_DIR,
    chapters: NLP_CHAPTERS,
    route: NLP_ROUTE,
    header: 'AI Topic',
    prefix: 'nlp',
    mapHeader: 'Chapter Map',
    chapterId: slugify,
    strictRefs: true,
    extraResolve,
  })

/* ---------------- Java & Spring (08-java, 09-spring; template java_notes_prompt_v3) ---------------- */

const JAVA_DIR = '08-java'
const JAVA_ROUTE = '/java'
const JAVA_CHAPTERS = {
  '01-Core-language & Object Model': 'Core language & object model',
  '02-Generics': 'Generics',
  '03-JVM-Internals': 'JVM internals',
  '04-Garbage-Collection': 'Garbage collection',
  '05-jmm': 'Java memory model',
  '06-Concurrency': 'Concurrency',
  '07-Collections': 'Collections',
  '08-Streams-and-Functional': 'Streams & functional',
  '09-Modern-Java': 'Modern Java',
  '10-Performance-and-Profiling': 'Performance & profiling',
  '11-Exception-Handling': 'Exception handling',
  '12-Frameworks': 'Frameworks (the JVM under Spring)',
  '14-deep-dives': 'Deep dives (pointers)',
}
const SPRING_DIR = '09-spring'
const SPRING_ROUTE = '/spring'
const SPRING_CHAPTERS = {
  '01-container': 'Container',
  '02-aop': 'AOP & proxies',
  '03-mvc': 'Spring MVC',
  '04-boot': 'Spring Boot',
  '05-data': 'Data & transactions',
  '06-security': 'Security',
  '07-comparatives': 'Spring vs Micronaut vs Quarkus',
  '08-ai-mcp': 'Spring AI & MCP',
  '09-hibernate': 'Hibernate',
}
/* ---------------- FastAPI and React (10-fast-api, 14-React; fastapi_notes_prompt_v2, react_notes_prompt_v3) ---------------- */

const FASTAPI_DIR = '10-fast-api'
const FASTAPI_ROUTE = '/fastapi'
const FASTAPI_CHAPTERS = {
  '00-positioning': 'Positioning',
  '01-routing-api-surface': 'Routing & the API surface',
  '02-dependency-injection': 'Dependency injection',
  '03-async-execution-model': 'Async execution model',
  '04-middleware-lifespan-wiring': 'Middleware, lifespan & wiring',
  '05-errors-auth-security': 'Errors, auth & security',
  '06-streaming-websockets': 'Streaming & WebSockets',
  '07-testing': 'Testing',
  '08-running-in-production': 'Running in production',
  '09-comparatives-breadth': 'Comparatives & breadth',
}

const REACT_DIR = '14-React'
const REACT_ROUTE = '/react'
const REACT_CHAPTERS = {
  '01-JS-Runtime-Foundations': 'JS runtime foundations',
  '02-React-Rendering-Model': 'Rendering model',
  '03-Hooks': 'Hooks',
  '04-State-Management': 'State management',
  '05-Data-Fetching-Async-UI': 'Data fetching & async UI',
  '06-Nextjs-App-Router': 'Next.js App Router',
  '07-Server-Components-Actions': 'Server Components & Actions',
  '08-Rendering-Strategies': 'Rendering strategies',
  '09-Caching': 'Caching',
  '10-Performance': 'Performance',
  '11-Styling': 'Styling',
  '12-Forms-Accessibility': 'Forms & accessibility',
  '13-Auth-Security-API-Boundary': 'Auth, security & the API boundary',
  '14-AI-Powered-UIs': 'AI-powered UIs',
  '15-Testing': 'Testing',
  '16-Build-Tooling': 'Build tooling',
  '17-Deployment-Observability': 'Deployment & observability',
  '18-Architecture-Staff-Lens': 'Architecture: the staff lens',
}

/* ---------------- Databases and Cloud (11-dbms, 12-devOps; dbms_notes_prompt_v1, cloud_notes_prompt_v1) ---------------- */

const DBMS_DIR = '11-dbms/Sql'
const DBMS_ROUTE = '/dbms'
const DBMS_CHAPTERS = {
  '01-Query-Writing': 'Query writing',
  '02-Schema-and-Indexing': 'Schema & indexing',
  '03-Transactions': 'Transactions',
  '04-Performance': 'Performance',
  '05-Scaling': 'Scaling',
  '06-Data-Systems': 'Data systems',
}
/** Reading order inside each DB section (the files carry no numbers); from dbms_index_v1. */
const DBMS_ORDER = [
  'SQL-Basics', 'NULL-Semantics', 'Joins', 'Aggregation-and-Group-By', 'Subqueries-and-Set-Ops', 'CTEs-and-Recursive', 'Window-Functions', 'Query-Patterns',
  'Schema-Design', 'Normalization-and-Denormalization', 'Index-Internals', 'Read-and-Write-Amplification',
  'ACID', 'Isolation-Levels', 'MVCC', 'Locks-and-Deadlocks',
  'Query-Optimization', 'Slow-Query-Debugging',
  'Replication', 'CAP-and-Consistency', 'Partitioning', 'Sharding', 'Caching-and-Pooling',
  'SQL-vs-NoSQL', 'OLTP-vs-OLAP', 'Row-vs-Columnar', 'CDC-and-Data-Pipelines', 'Vector-and-AI-Workloads',
]
const dbmsFileKey = (f) => {
  const i = DBMS_ORDER.indexOf(f.replace(/\.md$/, ''))
  return i < 0 ? f : `${String(i + 1).padStart(2, '0')}-${f}`
}
const CLOUD_DIR = '12-devOps'
const CLOUD_ROUTE = '/devops'
const CLOUD_CHAPTERS = {
  k8s: 'Kubernetes',
}
const cloudFileKey = (f) => f.replace(/^(\d+)_/, '$1-').replace(/_/g, '-')
const DBMS_DOCS = [{ slug: 'section-map', file: '11-dbms/00-index/dbms_index_v1.md' }]
const CLOUD_DOCS = [{ slug: 'section-map', file: '12-devOps/01-index/cloud_index_v3.md' }]

/* ---------------- JavaScript and TypeScript (13-js; js_ts_notes_prompt_v3) ---------------- */

const JS_DIR = '13-js'
const JS_ROUTE = '/javascript'
/** Two title prefixes in one series; interpolated into the series' RegExps. */
const JS_HEADER = '(?:JavaScript|TypeScript) Topic'
const JS_CHAPTERS = {
  '01-language-fundamentals': 'Language fundamentals',
  '02-Functions': 'Functions',
  '03-Arrays-and-Collections': 'Arrays & collections',
  '04-Asynchronous-Javascript': 'Asynchronous JavaScript',
  '05-Browser-and-DOM': 'Browser & DOM',
  '06-Object-model': 'Object model',
  '07-ES6-and-Modern-JS': 'Modern JS & modules',
  '08-TypeScript': 'TypeScript',
}
/** Reading order inside each JS section (the files carry no numbers); from js_index_v3. */
const JS_ORDER = [
  'JS-Execution-model', 'Hoisting', 'scope_and_closures', 'Data-types', 'Mutable-vs-Immutable',
  'Function-Types', 'Arrow-Functions', 'Debounce-vs-Throttle', 'Generators', 'Setters-and-getters',
  'Array-methods', 'Deep-vs-Shallow-Copy', 'Map-Set-WeakMap',
  'Event-Loop', 'Promises', 'Async-Await',
  'Event-Propagation', 'Event-Delegation', 'async-vs-defer', 'Browser-Storage',
  'this-binding', 'Prototypes', 'Classes-Object-Model',
  'Modern-Syntax', 'Module',
  'Structural-Typing', 'Any-Unknown-Never', 'Interfaces-vs-Types', 'Unions-and-Narrowing', 'Generics', 'Utility-Mapped-Conditional-Types', 'Literals-Enums-Satisfies', 'Tsconfig-and-Strict',
]
const jsFileKey = (f) => {
  const i = JS_ORDER.indexOf(f.replace(/\.md$/, ''))
  return i < 0 ? f : `${String(i + 1).padStart(2, '0')}-${f.replace(/_/g, '-')}`
}
// The snippets and the question map predate the templates: every section is an `#` heading, so they are demoted.
const JS_DOCS = [
  { slug: 'section-map', file: '13-js/00-index/js_index_v3.md' },
  { slug: 'tricky-snippets', file: '13-js/js-tricky-code-snippets.md', demote: true },
  { slug: 'question-map', file: '13-js/js_faqs.md', demote: true },
]

/** Section maps and the snippet bank: one page each, linked from the notes. */
const JVM_DOCS = {
  '08-java/00-index/00-java-questions': `${JAVA_ROUTE}/snippet-questions`,
  '08-java/00-index/java_index_v3': `${JAVA_ROUTE}/section-map`,
  '09-spring/00-index/spring_index_v2': `${SPRING_ROUTE}/section-map`,
  '10-fast-api/00-index/fastapi_index_v2': `${FASTAPI_ROUTE}/section-map`,
  '14-React/00-Index/react_index_v3': `${REACT_ROUTE}/section-map`,
  '11-dbms/00-index/dbms_index_v1': `${DBMS_ROUTE}/section-map`,
  '12-devOps/01-index/cloud_index_v3': `${CLOUD_ROUTE}/section-map`,
  ...Object.fromEntries(JS_DOCS.map((d) => [d.file.replace(/\.md$/, ''), `${JS_ROUTE}/${d.slug}`])),
}

/**
 * Java and Spring notes link to each other (`[[09-spring/02-aop/09-proxy-mechanics|…]]`), so both
 * pillars' routes are known before either is parsed: a note's slug is its filename without the
 * number, and a chapter map's is `<chapter>-map`, the same rule ingestNoteSeries applies.
 */
async function jvmRoutes() {
  const { readdir } = await import('node:fs/promises')
  const routes = new Map(Object.entries(JVM_DOCS))
  const short2 = new Map()
  // Python's chapter ids are its folder names (no slugify); the others slugify theirs.
  for (const [dir, chapters, route, chapterId, fileKey = (f) => f] of [
    [JAVA_DIR, JAVA_CHAPTERS, JAVA_ROUTE, slugify],
    [SPRING_DIR, SPRING_CHAPTERS, SPRING_ROUTE, slugify],
    [FASTAPI_DIR, FASTAPI_CHAPTERS, FASTAPI_ROUTE, slugify],
    [REACT_DIR, REACT_CHAPTERS, REACT_ROUTE, slugify],
    [PYTHON_DIR, PYTHON_CHAPTERS, PYTHON_ROUTE, (d) => d],
    [NETWORKING_DIR, NETWORKING_CHAPTERS, NETWORKING_ROUTE, (d) => d],
    [DBMS_DIR, DBMS_CHAPTERS, DBMS_ROUTE, slugify, dbmsFileKey],
    [CLOUD_DIR, CLOUD_CHAPTERS, CLOUD_ROUTE, slugify, cloudFileKey],
    [JS_DIR, JS_CHAPTERS, JS_ROUTE, slugify, jsFileKey],
    [AGENTS_DIR, AGENTS_CHAPTERS, AGENTS_ROUTE, slugify],
    [RAG_DIR, RAG_CHAPTERS, RAG_ROUTE, slugify],
    [ML_DIR, ML_CHAPTERS, ML_ROUTE, slugify],
    [DL_DIR, DL_CHAPTERS, DL_ROUTE, slugify],
    [EVALS_DIR, EVALS_CHAPTERS, EVALS_ROUTE, slugify],
    [LLM_DIR, LLM_CHAPTERS, LLM_ROUTE, slugify],
    [PROMPT_DIR, PROMPT_CHAPTERS, PROMPT_ROUTE, slugify],
    [NLP_DIR, NLP_CHAPTERS, NLP_ROUTE, slugify],
    [AGENTIC_DIR, AGENTIC_SECTIONS, AGENTIC_ROUTE, slugify],
    [VOICE_DIR, VOICE_CHAPTERS, VOICE_ROUTE, (d) => d],
  ]) {
    for (const chapterDir of Object.keys(chapters)) {
      let files = []
      try { files = await readdir(path.join(VAULT, dir, chapterDir)) } catch { continue }
      // A shared `breadth.md` holds several notes under title slugs, so it has no single route.
      for (const f of files.filter((x) => x.endsWith('.md') && x !== 'README.md' && !/^breadth\./.test(x))) {
        const stem = f.replace(/\.md$/, '')
        const slug = stem === '00-chapter-map' ? `${chapterId(chapterDir).replace(/^\d+-/, '')}-map` : agenticSlug(fileKey(f))
        // Lookups use a ref's last three parts, so a two-folder pillar (`01-System Design/01-Networking`) keys on its tail.
        routes.set([...dir.split('/'), chapterDir, stem].slice(-3).join('/'), `${route}/${slug}`)
        // `[[13-production-services/73-…]]`: chapter and stem only, kept when no other series shares them.
        const short = `${chapterDir}/${stem}`
        short2.set(short, short2.has(short) ? null : `${route}/${slug}`)
      }
    }
  }
  return (ref) => {
    if (!ref || /^[a-z]+:\/\//i.test(ref)) return null
    const key = decodeURIComponent(ref.split('#')[0].split('|')[0]).replace(/\.md$/, '').trim()
    const parts = key.split('/').filter((x) => x && x !== '.' && x !== '..')
    const hit = routes.get(parts.slice(-3).join('/')) ?? (parts.length === 2 ? short2.get(key) : null)
    if (hit) return hit
    // Game Day: a recall file is its recall page; a model answer opens that page at its question.
    const gd = /(?:^|\/)(?:02-Game-Day\/(?:model-answers\/)?|model-answers\/)(\d+-[A-Z0-9-]+)(?:\/(\d+)-[^/]*)?$/.exec(parts.join('/'))
    if (gd && existsSync(path.join(VAULT, '02-Game-Day', `${gd[1]}.md`))) {
      const slug = gd[1].replace(/^\d+-/, '').toLowerCase()
      return `/game-day/recall/${slug}${gd[2] ? `#${slug}-q${Number(gd[2])}` : ''}`
    }
    return null
  }
}

const ingestJvm = async () => {
  const resolve = await jvmRoutes()
  const common = { header: undefined, mapHeader: 'Chapter Map', chapterId: slugify, strictRefs: true, extraResolve: resolve }
  const java = await ingestNoteSeries({ ...common, dir: JAVA_DIR, chapters: JAVA_CHAPTERS, route: JAVA_ROUTE, header: 'Java Topic', prefix: 'java' })
  const spring = await ingestNoteSeries({ ...common, dir: SPRING_DIR, chapters: SPRING_CHAPTERS, route: SPRING_ROUTE, header: 'Spring Topic', prefix: 'spring' })
  // FastAPI and React link into Python, Networking and System Design as well as each other.
  const web = { ...common, codePrefix: true, extraResolve: (ref) => resolve(ref) ?? resolveSdDoc(ref) }
  const fastapi = await ingestNoteSeries({ ...web, dir: FASTAPI_DIR, chapters: FASTAPI_CHAPTERS, route: FASTAPI_ROUTE, header: 'FastAPI Topic', prefix: 'fastapi' })
  const react = await ingestNoteSeries({ ...web, dir: REACT_DIR, chapters: REACT_CHAPTERS, route: REACT_ROUTE, header: 'React Topic', prefix: 'react' })
  const dbms = await ingestNoteSeries({ ...web, codePrefix: false, dir: DBMS_DIR, chapters: DBMS_CHAPTERS, route: DBMS_ROUTE, header: 'Database Topic', prefix: 'dbms', fileKey: dbmsFileKey })
  const cloud = await ingestNoteSeries({ ...web, codePrefix: false, dir: CLOUD_DIR, chapters: CLOUD_CHAPTERS, route: CLOUD_ROUTE, header: 'Cloud Topic', prefix: 'devops', fileKey: cloudFileKey })
  const javascript = await ingestNoteSeries({ ...web, codePrefix: false, dir: JS_DIR, chapters: JS_CHAPTERS, route: JS_ROUTE, header: JS_HEADER, prefix: 'javascript', fileKey: jsFileKey })
  return { java, spring, fastapi, react, dbms, cloud, javascript, resolve: (ref) => resolve(ref) ?? resolveSdDoc(ref) }
}

async function ingestAgenticDecisions() {
  const { readdir } = await import('node:fs/promises')
  const parsed = []

  // Pass 1 — parse every note, so pass 2 knows which slugs the series actually publishes.
  for (const [dir, sectionTitle] of Object.entries(AGENTIC_SECTIONS)) {
    const abs = path.join(VAULT, AGENTIC_DIR, dir)
    let files
    try {
      files = (await readdir(abs)).filter((f) => f.endsWith('.md')).sort()
    } catch {
      console.log(`  skipped ${dir} (not present)`)
      continue
    }

    for (const file of files) {
      const md = await readFile(path.join(abs, file), 'utf8')
      const $ = cheerio.load(marked.parse(md, { gfm: true, mangle: false, headerIds: false }))
      const body = $('body')

      const rawTitle = text(body.find('h1').first())
      body.find('h1').first().remove()

      const lead = body.find('blockquote').first()
      const meta = parseDecisionMeta(text(lead))
      lead.remove()

      parsed.push({
        $,
        body,
        dir,
        sectionTitle,
        slug: agenticSlug(file),
        number: Number(/^(\d+)/.exec(file)?.[1] ?? 0),
        title: rawTitle.replace(/^Design (?:Decision|Problem):\s*/i, ''),
        ...meta,
      })
    }
  }

  const published = new Set(parsed.map((n) => n.slug))
  const sections = []

  // Pass 2 — links to other decision notes become site routes; links to anything else
  // (prompt files, concept notes) fall through to rewriteLinks and flatten to plain text.
  for (const note of parsed) {
    const { $, body } = note
    body.find('a[href$=".md"]').each((_, node) => {
      const a = $(node)
      const m = /(?:^|\/)([^/]+)\.md$/.exec(a.attr('href') ?? '')
      const slug = m && agenticSlug(m[1])
      if (slug && published.has(slug)) a.attr('href', `${AGENTIC_ROUTE}/${slug}`)
    })
    rewriteLinks($, body)
    promoteMermaidFences($, body)
    flattenVaultRefsWithin($, body)

    const section = sections.find((s) => s.id === note.dir) ?? { id: note.dir, title: note.sectionTitle, notes: [] }
    if (!sections.includes(section)) sections.push(section)
    section.notes.push({
      slug: note.slug,
      number: note.number,
      title: note.title,
      category: note.category,
      relevance: note.relevance,
      tier: note.tier,
      created: note.created,
      section: note.dir,
      sectionTitle: note.sectionTitle,
      headings: collectHeadings($, body),
      html: inner(body),
    })
  }

  for (const section of sections) {
    await write(`agentic-${section.id.replace(/^\d+-/, '')}.json`, section)
    console.log(`  parsed ${section.id} → ${section.notes.length} decision notes`)
  }
  return sections
}

/* ---------------- Manifest (nav + search, kept small for the main bundle) ---------------- */

async function writeManifest(dsa, caseStudies, webrtc, utils, aiSystems, gameDay, agentic, networking, voice, python, prompt, llm, practice, aiCoding, pythonDocs, javaDocs, jvm, springDocs, lld, sdDocs, pagers, projectDocs, evals, nlp, fastapiDocs, reactDocs, dbmsDocs, cloudDocs, javascriptDocs, agents, rag, ml, dl) {
  const practiceProblems = practice.families.flatMap((f) => f.groups.flatMap((g) => g.problems))
  await write('manifest.json', {
    dsaPractice: { total: practiceProblems.length, l1: practiceProblems.filter((p) => p.l1).length },
    dsa: {
      patterns: dsa.families.flatMap((f) =>
        f.patterns.map((p) => ({ id: p.id, name: p.name, family: f.name, count: p.problems.length })),
      ),
      problems: dsa.families.flatMap((f) =>
        f.patterns.flatMap((p) =>
          p.problems.map((q) => ({ id: q.id, title: q.title, pattern: p.name, difficulty: q.difficulty })),
        ),
      ),
    },
    caseStudies: caseStudies.studies.map(({ html: _html, headings, ...rest }) => ({
      ...rest,
      headings: headings.filter((h) => h.level === 2),
    })),
    webrtc: webrtc.cards.map((c) => ({ id: c.id, number: c.number, title: c.title, topic: c.topic })),
    aiSystems: aiSystems.docs.map(({ html: _html, ...doc }) => ({
      ...doc,
      headings: doc.headings.filter((h) => h.level === 2),
    })),
    gameDay: gameDay.topics.map((t) => ({
      slug: t.slug,
      number: t.number,
      icon: t.icon,
      title: t.title,
      count: t.bands.reduce((n, b) => n + b.questions.length, 0),
      bands: t.bands.map((b) => ({ id: b.id, letter: b.letter, name: b.name, count: b.questions.length })),
    })),
    gameDayIndustry: gameDay.industry,
    agenticDecisions: agentic.flatMap((sec) =>
      sec.notes.map((n) => ({
        slug: n.slug,
        order: n.number > 0 ? String(n.number) : undefined,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: sec.id,
        sectionTitle: sec.title,
      })),
    ),
    networking: networking.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    voice: voice.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        category: n.category,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    promptEngineering: prompt.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    llmProduction: llm.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    llmEvals: evals.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    agentNotes: agents.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    mlNotes: ml.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    dlNotes: dl.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    ragNotes: rag.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    nlpClassical: nlp.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    python: python.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    gameDayDocs: gameDay.docs.map(({ html: _html, ...d }) => ({
      ...d,
      headings: d.headings.filter((h) => h.level === 2),
    })),
    aiCodingDocs: aiCoding.map(({ html: _html, ...d }) => ({
      ...d,
      headings: d.headings.filter((h) => h.level === 2),
    })),
    pythonDocs: pythonDocs.map(({ html: _html, ...d }) => ({
      ...d,
      headings: d.headings.filter((h) => h.level === 2),
    })),
    javaDocs: javaDocs.map(({ html: _html, ...d }) => ({
      ...d,
      headings: d.headings.filter((h) => h.level === 2),
    })),
    springDocs: springDocs.map(({ html: _html, ...d }) => ({
      ...d,
      headings: d.headings.filter((h) => h.level === 2),
    })),
    fastapiDocs: fastapiDocs.map(({ html: _html, ...d }) => ({
      ...d,
      headings: d.headings.filter((h) => h.level === 2),
    })),
    reactDocs: reactDocs.map(({ html: _html, ...d }) => ({
      ...d,
      headings: d.headings.filter((h) => h.level === 2),
    })),
    dbmsDocs: dbmsDocs.map(({ html: _html, ...d }) => ({ ...d, headings: d.headings.filter((h) => h.level === 2) })),
    cloudDocs: cloudDocs.map(({ html: _html, ...d }) => ({ ...d, headings: d.headings.filter((h) => h.level === 2) })),
    javascriptDocs: javascriptDocs.map(({ html: _html, ...d }) => ({ ...d, headings: d.headings.filter((h) => h.level === 2) })),
    javascriptNotes: jvm.javascript.flatMap((ch) =>
      ch.notes.map((n) => ({ slug: n.slug, order: n.order, title: n.title, tier: n.tier, relevance: n.relevance, section: ch.id, sectionTitle: ch.title })),
    ),
    dbmsNotes: jvm.dbms.flatMap((ch) =>
      ch.notes.map((n) => ({ slug: n.slug, order: n.order, title: n.title, tier: n.tier, relevance: n.relevance, section: ch.id, sectionTitle: ch.title })),
    ),
    cloudNotes: jvm.cloud.flatMap((ch) =>
      ch.notes.map((n) => ({ slug: n.slug, order: n.order, title: n.title, tier: n.tier, relevance: n.relevance, section: ch.id, sectionTitle: ch.title })),
    ),
    fastapiNotes: jvm.fastapi.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    reactNotes: jvm.react.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    javaNotes: jvm.java.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    springNotes: jvm.spring.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    lld: lld.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        relevance: n.relevance,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    pagers: pagers.flatMap((ch) =>
      ch.notes.map((n) => ({
        slug: n.slug,
        order: n.order,
        title: n.title,
        tier: n.tier,
        priority: n.priority,
        status: n.status,
        section: ch.id,
        sectionTitle: ch.title,
      })),
    ),
    projectDocs: projectDocs.map(({ html: _html, ...d }) => ({
      ...d,
      headings: d.headings.filter((h) => h.level === 2),
    })),
    sdDocs: sdDocs.map(({ html: _html, ...d }) => ({
      ...d,
      headings: d.headings.filter((h) => h.level === 2),
    })),
    dsaUtils: utils.flatMap((u) =>
      u.sections.flatMap((s) =>
        s.helpers.filter((h) => h.id).map((h) => ({ lang: u.lang, id: h.id, name: h.name, section: s.title })),
      ),
    ),
  })
}

await mkdir(OUT, { recursive: true })
console.log(`Vault: ${VAULT}`)
const utils = []
for (const u of UTILS) utils.push(await ingestUtils(u))
const agentic = await ingestAgenticDecisions()
const lld = await ingestLld()
for (const ch of lld) for (const n of ch.notes) LLD_STEMS.set(n.stem ?? '', `${LLD_ROUTE}/${n.slug}`)
const pagers = await ingestPagers()
const sdDocs = await ingestSdDocs()
const projectDocs = await ingestProjectDocs()
const networking = await ingestNetworking()
const voice = await ingestVoice()
const python = await ingestPython()
// The AI pillars link to each other and to System Design, so they share one resolver.
const resolveRoute = await jvmRoutes()
const resolveAi = (ref) => resolveRoute(ref) ?? resolveSdDoc(ref)
const prompt = await ingestPrompt(resolveAi)
const llm = await ingestLlm(resolveAi)
const evals = await ingestEvals(resolveAi)
const nlp = await ingestNlp(resolveAi)
const agents = await ingestAgents(resolveAi)
const rag = await ingestRag(resolveAi)
const ml = await ingestMl(resolveAi)
const dl = await ingestDl(resolveAi)
const jvm = await ingestJvm()
const dsa = await ingestColdRecall()
await writeManifest(
  dsa,
  await ingestCaseStudies(),
  await ingestWebRtc(),
  utils,
  await ingestAiSystems(agentic),
  await ingestGameDay(),
  agentic,
  networking,
  voice,
  python,
  prompt,
  llm,
  await ingestPractice(dsa),
  await ingestAiCodingDocs(),
  await ingestSnippetDocs(PYTHON_DOCS, 'python-docs.json'),
  await ingestSnippetDocs(JAVA_DOCS, 'java-docs.json', jvm.resolve),
  jvm,
  await ingestSnippetDocs(SPRING_DOCS, 'spring-docs.json', jvm.resolve),
  lld,
  sdDocs,
  pagers,
  projectDocs,
  evals,
  nlp,
  await ingestSnippetDocs(FASTAPI_DOCS, 'fastapi-docs.json', jvm.resolve),
  await ingestSnippetDocs(REACT_DOCS, 'react-docs.json', jvm.resolve),
  await ingestSnippetDocs(DBMS_DOCS, 'dbms-docs.json', jvm.resolve),
  await ingestSnippetDocs(CLOUD_DOCS, 'devops-docs.json', jvm.resolve),
  await ingestSnippetDocs(JS_DOCS, 'javascript-docs.json', jvm.resolve),
  agents,
  rag,
  ml,
  dl,
)
