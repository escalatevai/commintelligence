import { useCallback, useEffect, useState } from 'react'

import { ApiError, get } from './api'
import type { Client, DraftItem, MentionRow, Source, Triage } from '../data'

/* Typed reads from the Worker, with loading and error state for the pages. */

export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(!!path)
  const [version, setVersion] = useState(0)
  const reload = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    if (!path) return
    let live = true
    setLoading(true)
    get<T>(path)
      .then((d) => {
        if (!live) return
        setData(d)
        setError('')
      })
      .catch((err: unknown) => {
        if (!live) return
        setError(err instanceof ApiError || err instanceof Error ? err.message : 'Could not load the desk.')
      })
      .finally(() => live && setLoading(false))
    return () => {
      live = false
    }
  }, [path, version])

  return { data, error, loading, reload }
}

export type CoverageResponse = { items: MentionRow[] }
export type SignalResponse = { item: MentionRow; client: Client; related: MentionRow[]; siblings: MentionRow[]; total: number }
export type ClientsResponse = { clients: Client[]; stats: Record<string, { items: number; whatsapp: number; linkedinCompany?: number; linkedinLinkOnly?: number; linkedinPlatform?: number; linkedinIncidental?: number }> }
export type FeedsResponse = { feeds: Source[] }
export type DraftsResponse = { drafts: DraftItem[] }
export type SearchResponse = { items: MentionRow[]; mode: 'vectorize' | 'd1' }

export const useCoverage = () => useApi<CoverageResponse>('/api/coverage?limit=200')
export const useClients = () => useApi<ClientsResponse>('/api/clients')
export const useFeeds = () => useApi<FeedsResponse>('/api/feeds')
export const useDrafts = () => useApi<DraftsResponse>('/api/drafts')
export const useSignal = (id: string) => useApi<SignalResponse>(`/api/coverage/${encodeURIComponent(id)}`)

export type { Triage }
