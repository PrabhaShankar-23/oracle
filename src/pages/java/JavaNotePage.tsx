import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { JvmChapter } from '../../content/types'

// One lazy chunk per chapter, so a note loads only its own chapter's payload.
const CHUNKS = import.meta.glob<{ default: JvmChapter }>('../../content/generated/java-*.json')

/** A topic note from the vault's Java pillar (template java_notes_prompt_v3). */
export default function JavaNotePage() {
  return (
    <NotePage
      index={manifest.javaNotes}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/java-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'Java', to: '/java' }]}
      relevanceLabel="level"
    />
  )
}
