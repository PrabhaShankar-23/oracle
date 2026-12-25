import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { JvmChapter } from '../../content/types'

// One lazy chunk per chapter, so a note loads only its own chapter's payload.
const CHUNKS = import.meta.glob<{ default: JvmChapter }>('../../content/generated/fastapi-*.json')

/** A topic note from the vault's FastAPI pillar (template fastapi_notes_prompt_v2). */
export default function FastApiNotePage() {
  return (
    <NotePage
      index={manifest.fastapiNotes}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/fastapi-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'FastAPI', to: '/fastapi' }]}
      relevanceLabel="level"
    />
  )
}
