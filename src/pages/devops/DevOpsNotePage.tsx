import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { JvmChapter } from '../../content/types'

// One lazy chunk per chapter, so a note loads only its own chapter's payload.
const CHUNKS = import.meta.glob<{ default: JvmChapter }>('../../content/generated/devops-*.json')

/** A topic note from the vault's DevOps pillar (template cloud_notes_prompt_v1). */
export default function DevOpsNotePage() {
  return (
    <NotePage
      index={manifest.cloudNotes}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/devops-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'DevOps', to: '/devops' }]}
      relevanceLabel="level"
    />
  )
}
