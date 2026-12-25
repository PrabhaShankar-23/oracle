import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { JvmChapter } from '../../content/types'

// One lazy chunk per chapter, so a note loads only its own chapter's payload.
const CHUNKS = import.meta.glob<{ default: JvmChapter }>('../../content/generated/react-*.json')

/** A topic note from the vault's React pillar (template react_notes_prompt_v3). */
export default function ReactNotePage() {
  return (
    <NotePage
      index={manifest.reactNotes}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/react-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'React', to: '/react' }]}
      relevanceLabel="level"
    />
  )
}
