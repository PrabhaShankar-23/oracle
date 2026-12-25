import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { JvmChapter } from '../../content/types'

// One lazy chunk per chapter, so a note loads only its own chapter's payload.
const CHUNKS = import.meta.glob<{ default: JvmChapter }>('../../content/generated/dbms-*.json')

/** A topic note from the vault's DBMS pillar (template dbms_notes_prompt_v1). */
export default function DbmsNotePage() {
  return (
    <NotePage
      index={manifest.dbmsNotes}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/dbms-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'DBMS', to: '/dbms' }]}
      relevanceLabel="level"
    />
  )
}
