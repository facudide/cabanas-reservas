import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import { api } from './config/api.config'
import { login, logout } from './store/auth.slice'
import { store } from './store/store'

function renderAdmin() {
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    </Provider>,
  )
}

afterEach(() => {
  cleanup()
  store.dispatch(logout())
  vi.restoreAllMocks()
})

it('redirige al login cuando no hay sesión', async () => {
  renderAdmin()
  expect((await screen.findByRole('heading', {}, { timeout: 4000 })).textContent).toBe('Iniciá sesión')
})

it('redirige a la portada si el rol no tiene permiso', async () => {
  vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [] } })
  store.dispatch(login({ token: 'prueba', user: { role: 'otro' } }))
  renderAdmin()
  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Entre el río y el campo')
})

it('envía el token al recuperar el usuario y espera el rol antes de mostrar el panel', async () => {
  store.dispatch(login({ token: 'prueba', user: null }))
  const adapter = vi.fn().mockResolvedValueOnce({ data: { user: { role: 'admin' } } }).mockResolvedValue({ data: { items: [] } })
  const get = api.get.bind(api)
  vi.spyOn(api, 'get').mockImplementation((url, config) => get(url, { ...config, adapter }))

  renderAdmin()
  expect(screen.queryByText('Agenda')).toBeNull()
  expect((await screen.findByRole('heading')).textContent).toBe('Agenda')
  const [request] = adapter.mock.calls[0]
  expect(request.url).toBe('/users/me')
  expect(request.headers.Authorization).toBe('Bearer prueba')
})

it('muestra el error del servidor, permite reintentar y descarta un token vencido', async () => {
  store.dispatch(login({ token: 'prueba', user: null }))
  vi.spyOn(api, 'get')
    .mockRejectedValueOnce({ response: { status: 503, data: { message: 'Servicio en mantenimiento' } } })
    .mockRejectedValueOnce({ response: { status: 401 } })

  renderAdmin()
  expect((await screen.findByRole('alert')).textContent).toBe('Servicio en mantenimiento')
  expect(localStorage.getItem('token')).toBe('prueba')
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
  expect((await screen.findByRole('heading')).textContent).toBe('Iniciá sesión')
  expect(localStorage.getItem('token')).toBeNull()
})
