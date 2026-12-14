import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { JvmChapter } from '../../content/types'

// One lazy chunk per chapter, so a note loads only its own chapter's payload.
const CHUNKS = import.meta.glob<{ default: JvmChapter }>('../../content/generated/spring-*.json')

/** A topic note from the vault's Spring pillar (template java_notes_prompt_v3). */
export default function SpringNotePage() {
  return (
    <NotePage
      index={manifest.springNotes}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/spring-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'Spring', to: '/spring' }]}
      relevanceLabel="level"
    />
  )
}
