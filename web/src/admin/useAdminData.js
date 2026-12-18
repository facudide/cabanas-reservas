import { useEffect, useState } from 'react'
import { api } from '../config/api.config'
import { getErrorMessage } from '../config/errors'

export default function useAdminData(path) {
  const [result, setResult] = useState(null)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    api.get(path, { signal })
      .then(({ data }) => {
        if (!signal.aborted) setResult({ path, revision, data })
      })
      .catch((error) => {
        if (!signal.aborted) setResult({ path, revision, error: getErrorMessage(error) })
      })
    return () => controller.abort()
  }, [path, revision])

  const current = result?.path === path && result.revision === revision
  return {
    data: current ? result.data : null,
    error: current ? result.error : '',
    retry: () => setRevision((value) => value + 1),
  }
}
