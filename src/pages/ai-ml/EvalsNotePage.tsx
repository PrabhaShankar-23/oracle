import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { LlmChapter } from '../../content/types'

// One lazy chunk per chapter, so a note loads only its own chapter's payload.
const CHUNKS = import.meta.glob<{ default: LlmChapter }>('../../content/generated/evals-*.json')

/** A note from the vault's LLM-evals pillar: eight chapters from error analysis to online evals. */
export default function EvalsNotePage() {
  return (
    <NotePage
      index={manifest.llmEvals}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/evals-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'AI / ML', to: '/ai-ml' }, { label: 'LLM evals' }]}
      relevanceLabel="level"
    />
  )
}
