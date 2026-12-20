import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { LlmChapter } from '../../content/types'

// One lazy chunk per chapter, so a note loads only its own chapter's payload.
const CHUNKS = import.meta.glob<{ default: LlmChapter }>('../../content/generated/nlp-*.json')

/** A note from the vault's classical-NLP pillar: fourteen chapters from text to systems. */
export default function NlpNotePage() {
  return (
    <NotePage
      index={manifest.nlpClassical}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/nlp-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'AI / ML', to: '/ai-ml' }, { label: 'Classical NLP' }]}
      relevanceLabel="level"
    />
  )
}
