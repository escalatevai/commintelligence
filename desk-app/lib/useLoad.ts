import { useCallback, useEffect, useState } from 'react'

import { ApiError, get } from './api'

/** One GET request with loading, error and a reload function. A null path waits. */
export function useLoad<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(!!path)

  const reload = useCallback(() => {
    if (!path) {
      setLoading(false)
      return
    }
    let live = true
    setLoading(true)
    setError('')
    get<T>(path)
      .then((d) => {
        if (!live) return
        setData(d)
        setError('')
      })
      .catch((err: unknown) => {
        if (live) setError(err instanceof ApiError ? err.message : 'Could not load this screen.')
      })
      .finally(() => {
        if (live) setLoading(false)
      })
    return () => {
      live = false
    }
  }, [path])

  useEffect(reload, [reload])

  return { data, error, loading, reload, setData }
}
