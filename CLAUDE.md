# CLAUDE.md

Guidance for Claude Code in this repo.

## What this is

A React site publishing the **Builder's Handbook** vault (`~/Builders-Handbook`) section by section. A script pulls vault content into committed JSON. The vault is **read-only from here**, except `npm run vault:walkthroughs`.

Deploy: `scripts/deploy-aws.sh [--no-build]` (build → S3 `oracle-site-822940159660` → CloudFront `ERFSFT6EXOJIH` invalidation; profile `resodesk-admin`; live at https://oracle.resodesk.com).

## Commands

```bash
npm run dev                 # dev server
npm run ingest              # vault → src/content/generated/*.json (VAULT_DIR=… overrides the path)
npm run vault:walkthroughs  # write src/content/deep walkthroughs into the vault's 03-dsa-cold-recall.html, then ingest
npm run build               # tsc -b + production build to dist/
npm run preview             # serve dist/
npm run lint                # oxlint
```

## Stack

React 19 · Vite 8 · TypeScript 6 · React Router 8 (declarative `BrowserRouter`) · MUI 9, Material Design 3 theme · Mermaid 12, Observable Plot, highlight.js (lazy) · `marked`, `yaml`, `cheerio` (ingest only).

## Layout

- `src/theme/theme.ts`: **the only place** for type scale, breakpoints, radii, component defaults, `chartColors()` and layout constants (`HEADER_HEIGHT`, `CONTENT_MAX_WIDTH`, `READING_MAX_WIDTH`, `SIDEBAR_WIDTH`). Colour values live in `src/theme/schemes/`, one file per scheme; components read `theme.vars.palette.*`.
- `src/content/sections.ts`: site map, **DSA first, then vault folder order** (the sidebar follows it), nav pages and search index. `pages: []` shows "Soon".
- `src/content/generated/`: ingest output. **Don't hand-edit; re-run ingest.** `manifest.json` is in the main bundle; other JSON only in lazy pages.
- `src/content/deep/`: cold recall walkthroughs keyed by problem id, drawn by `RecallDiagram`; the vault gets the same SVG from `src/lib/recallDiagramSvg.ts`. Keep both free of runtime imports (Node loads them). How to write them: `claude/walkthrough-guide.md`.
- `src/content/playbook.ts`: hand-written DSA playbook rendered by `PlaybookPage` (blocks `flow`, `checklist`, `table`, `cards`, `bullets`, `compare`, `code`, `callout`); ids and titles in `playbookIndex.ts` so nav and search skip the prose.
- Charts: a ```` ```chart ```` YAML fence is validated by `validateChart` in the ingest (`ChartSpec` in `types.ts`) and drawn by `src/lib/chart.ts`. Spec: vault `02-Game-Day/meta_prompts/model_answer_prompt_v1.md` §5a.
- `src/components/layout/`: `AppShell`, `DualSideNav` (rail plus layered `SideNav` panels), `NavDrawer`, `GlobalSearch`, colour and forest toggles.
- `src/components/content/`: `PageContainer`, `PageHeader`, `HtmlContent`, `NotePage`, `TableOfContents`, `articleStyles`; tables use the one style in `tableStyles.ts` / `DataTable`.
- `src/pages/`: one folder per section, `lazy()`-loaded in `src/App.tsx`.

## Adding a page from the vault

1. Extend `scripts/ingest-vault.mjs` (structured JSON where the source is regular, cleaned HTML otherwise; Markdown via `marked`, see `ingestAiSystems`). A note pillar is usually one `*_DIR` / `*_ROUTE` / `*_CHAPTERS` (or `*_DOCS`) entry. Put nav and search data in `manifest.json`.
2. Add types to `src/content/types.ts`, a page under `src/pages/<section>/`, a lazy route in `App.tsx`.
3. Add it to `sections.ts` (and search entries).
4. Follow the responsive guide and its checklist.

## Building features

For anything bigger than a small fix use `/feature-flow` (`~/.claude/skills/feature-flow`). Commands, tests and definition of done: `claude/feature-flow.md`; plans go in `claude/features/`.

## Responsive and UI rules

@claude/responsive-guide.md
