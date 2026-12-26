import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { LlmChapter } from '../../content/types'

// One lazy chunk per chapter, so a note loads only its own chapter's payload.
const CHUNKS = import.meta.glob<{ default: LlmChapter }>('../../content/generated/agents-*.json')

/** A note from the vault's Agentic-AI pillar: thirteen chapters from the core loop to agent platforms. */
export default function AgentNotePage() {
  return (
    <NotePage
      index={manifest.agentNotes}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/agents-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'AI / ML', to: '/ai-ml' }, { label: 'Agentic AI' }]}
      relevanceLabel="level"
    />
  )
}
