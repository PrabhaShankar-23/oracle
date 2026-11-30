import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { LlmChapter } from '../../content/types'

// One lazy chunk per chapter, so a note loads only its own chapter's payload.
const CHUNKS = import.meta.glob<{ default: LlmChapter }>('../../content/generated/llm-*.json')

/** A note from the vault's LLM-production pillar: thirteen chapters along the life of a model. */
export default function LlmNotePage() {
  return (
    <NotePage
      index={manifest.llmProduction}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/llm-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'AI / ML', to: '/ai-ml' }, { label: 'LLM production' }]}
      relevanceLabel="level"
    />
  )
}
