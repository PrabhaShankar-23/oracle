import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { LlmChapter } from '../../content/types'

// One lazy chunk per chapter, so a note loads only its own chapter's payload.
const CHUNKS = import.meta.glob<{ default: LlmChapter }>('../../content/generated/rag-*.json')

/** A note from the vault's RAG pillar: twelve chapters from ingestion to production systems. */
export default function RagNotePage() {
  return (
    <NotePage
      index={manifest.ragNotes}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/rag-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'AI / ML', to: '/ai-ml' }, { label: 'RAG' }]}
      relevanceLabel="level"
    />
  )
}
