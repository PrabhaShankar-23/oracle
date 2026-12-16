import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import VaultDocArticle from '../../components/content/VaultDocArticle'
import { manifest } from '../../content/sections'
import type { SdDoc, SdDocs } from '../../content/types'
import NotFoundPage from '../NotFoundPage'

/** A project write-up from the vault's `16-projects`: Utkarsh's agent graph, voice pipeline and decisions. */
export default function ProjectDocPage() {
  const { slug = '' } = useParams()
  const [doc, setDoc] = useState<SdDoc | null>(null)
  const summary = manifest.projectDocs.find((d) => d.slug === slug)

  useEffect(() => {
    if (!summary) return
    let live = true
    void import('../../content/generated/project-docs.json').then((m) => {
      if (live) setDoc((m.default as SdDocs).docs.find((d) => d.slug === slug) ?? null)
    })
    return () => {
      live = false
    }
  }, [slug, summary])

  if (!summary) return <NotFoundPage />

  return (
    <VaultDocArticle
      crumbs={[
        { label: 'Projects', to: '/projects' },
        { label: `Utkarsh · ${summary.group.replace(/^\d+\s+/, '')}` },
        { label: summary.title },
      ]}
      title={summary.title}
      subtitle={summary.description}
      headings={summary.headings}
      doc={doc}
    />
  )
}
