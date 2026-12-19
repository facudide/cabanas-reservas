import { useCallback, useEffect, useState } from 'react'
import { api } from '../config/api.config'
import { getErrorMessage } from '../config/errors'

export function usePublicData(request) {
  const [result, setResult] = useState(null)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    request(signal)
      .then((data) => {
        if (signal.aborted) return
        if (!data || typeof data !== 'object') throw new Error('Respuesta inválida')
        setResult({ request, revision, data })
      })
      .catch((error) => {
        if (!signal.aborted) {
          setResult({ request, revision, error: getErrorMessage(error), status: error.response?.status })
        }
      })
    return () => controller.abort()
  }, [request, revision])

  // Al cambiar de página no mostramos los datos de la consulta anterior.
  const current = result?.request === request && result.revision === revision
  return {
    data: current ? result.data : null,
    error: current ? result.error : '',
    status: current ? result.status : undefined,
    retry: () => setRevision((value) => value + 1),
  }
}

export default function usePublicGet(path, params) {
  const request = useCallback((signal) => (
    api.get(path, { signal, params }).then(({ data }) => data)
  ), [path, params])
  return usePublicData(request)
}
