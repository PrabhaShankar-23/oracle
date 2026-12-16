import NotePage from '../../components/content/NotePage'
import { manifest } from '../../content/sections'
import type { NetworkingChapter } from '../../content/types'

// One lazy chunk per topic folder, so a pager loads only its own folder's payload.
const CHUNKS = import.meta.glob<{ default: NetworkingChapter }>('../../content/generated/pager-*.json')

/** A design pager: the 1–3 page revision note that owns one concept (vault restructure v1, Dec 2026). */
export default function PagerNotePage() {
  return (
    <NotePage
      index={manifest.pagers.map((n) => ({ ...n, relevance: n.priority }))}
      chunks={CHUNKS}
      chunkKey={(section) => `../../content/generated/pager-${section.replace(/^\d+-/, '')}.json`}
      crumbs={[{ label: 'System Design', to: '/system-design' }, { label: 'Pagers' }]}
      relevanceLabel="priority"
    />
  )
}
