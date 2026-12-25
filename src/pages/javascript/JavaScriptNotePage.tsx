import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { JvmChapter } from '../../content/types'

// One lazy chunk per chapter, so a note loads only its own chapter's payload.
const CHUNKS = import.meta.glob<{ default: JvmChapter }>('../../content/generated/javascript-*.json')

/** A topic note from the vault's JavaScript and TypeScript pillar (template js_ts_notes_prompt_v3). */
export default function JavaScriptNotePage() {
  return (
    <NotePage
      index={manifest.javascriptNotes}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/javascript-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'JavaScript', to: '/javascript' }]}
      relevanceLabel="level"
    />
  )
}
