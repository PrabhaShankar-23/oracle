import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { LlmChapter } from '../../content/types'

// One lazy chunk per chapter, so a note loads only its own chapter's payload.
const CHUNKS = import.meta.glob<{ default: LlmChapter }>('../../content/generated/dl-*.json')

/** A note from the vault's deep learning pillar: ten chapters from the perceptron to serving. */
export default function DlNotePage() {
  return (
    <NotePage
      index={manifest.dlNotes}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/dl-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'AI / ML', to: '/ai-ml' }, { label: 'Deep learning' }]}
      relevanceLabel="level"
    />
  )
}
