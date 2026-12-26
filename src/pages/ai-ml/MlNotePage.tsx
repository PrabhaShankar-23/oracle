import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { LlmChapter } from '../../content/types'

// One lazy chunk per chapter, so a note loads only its own chapter's payload.
const CHUNKS = import.meta.glob<{ default: LlmChapter }>('../../content/generated/ml-*.json')

/** A note from the vault's machine learning pillar: fifteen chapters from framing to production. */
export default function MlNotePage() {
  return (
    <NotePage
      index={manifest.mlNotes}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/ml-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'AI / ML', to: '/ai-ml' }, { label: 'Machine learning' }]}
      relevanceLabel="level"
    />
  )
}
