import { useCallback, useEffect, useState } from 'react'
import { api } from './api.js'

/* Небольшой хук загрузки данных из API: { data, loading, error, reload } */
export function useApi(path, enabled = true) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState('')

  const reload = useCallback(() => {
    if (!path || !enabled) { setLoading(false); return }
    setLoading(true)
    setError('')
    api.get(path)
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [path, enabled])

  useEffect(() => { reload() }, [reload])

  return { data, loading, error, reload }
}
