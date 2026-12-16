import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Outlet } from 'react-router-dom'
import { api } from '../config/api.config'
import { getErrorMessage } from '../config/errors'
import { logout, setUser } from '../store/auth.slice'
import ErrorAlert from './ErrorAlert'

export default function Container() {
  const { token, user } = useSelector((state) => state.auth)
  const dispatch = useDispatch()
  const [serverError, setServerError] = useState('')

  useEffect(() => {
    if (!token || user || serverError) return

    const controller = new AbortController()
    api.get('/users/me', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) dispatch(setUser(data.user))
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error.response?.status === 401) dispatch(logout())
        else setServerError(getErrorMessage(error))
      })

    return () => controller.abort()
  }, [dispatch, token, user, serverError])

  if (token && !user) {
    if (!serverError) return <p role="status">Cargando sesión…</p>
    return (
      <>
        <ErrorAlert message={serverError} />
        <button onClick={() => setServerError('')}>Reintentar</button>
      </>
    )
  }

  return <Outlet />
}
