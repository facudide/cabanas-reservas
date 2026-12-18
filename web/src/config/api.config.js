import axios from 'axios'
import { store } from '../store/store'
import { logout } from '../store/auth.slice'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(undefined, (error) => {
  const { config, response } = error
  const { token } = store.getState().auth
  if (response?.status === 401 && config?.url.startsWith('/admin/') &&
      token && config.headers.Authorization === `Bearer ${token}`) {
    store.dispatch(logout())
  }
  return Promise.reject(error)
})
