import { configureStore } from '@reduxjs/toolkit'
import auth from './auth.slice'

let savedToken = localStorage.getItem('token')

export const store = configureStore({
  reducer: { auth },
  preloadedState: { auth: { token: savedToken, user: null } },
})

store.subscribe(() => {
  const { token } = store.getState().auth
  if (token === savedToken) return

  if (token) localStorage.setItem('token', token)
  else localStorage.removeItem('token')
  savedToken = token
})
