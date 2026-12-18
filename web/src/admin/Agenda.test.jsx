import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import Admin from './Admin'
import { api } from '../config/api.config'
import { login, logout } from '../store/auth.slice'
import { store } from '../store/store'

const session = { token: 'prueba', user: { role: 'admin' } }
const cabana = { id: 'c1', nombre: 'El Sauce', lugar: { nombre: 'Rancho' }, activa: true }

function renderPanel(path) {
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/admin' + path]}>
        <Routes><Route path="/admin/*" element={<Admin />} /></Routes>
      </MemoryRouter>
    </Provider>,
  )
}

afterEach(() => {
  cleanup()
  delete HTMLDialogElement.prototype.showModal
  delete HTMLDialogElement.prototype.close
  store.dispatch(logout())
  vi.restoreAllMocks()
})

it('valida el login, muestra errores de la API y guarda la sesión', async () => {
  vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [] } })
  const post = vi.spyOn(api, 'post')
    .mockRejectedValueOnce({ response: { data: { message: 'Credenciales incorrectas' } } })
    .mockResolvedValueOnce({ data: session })
  renderPanel('/login')
  const submit = screen.getByRole('button', { name: 'Ingresar' })
  expect(submit.disabled).toBe(true)
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'Admin@example.org' } })
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'prueba' } })
  await waitFor(() => expect(submit.disabled).toBe(false))
  fireEvent.click(submit)
  expect((await screen.findByRole('alert')).textContent).toBe('Credenciales incorrectas')
  expect(post).toHaveBeenCalledWith('/auth/login', { email: 'admin@example.org', password: 'prueba' })
  fireEvent.click(submit)
  await waitFor(() => expect(localStorage.getItem('token')).toBe('prueba'))
})

it('consulta el mes por cabaña y distingue noches consecutivas y bloqueos', async () => {
  store.dispatch(login(session))
  const get = vi.spyOn(api, 'get')
    .mockResolvedValueOnce({ data: { items: [cabana] } })
    .mockResolvedValueOnce({ data: { items: [
      { id: 'r', tipo: 'reserva', desde: '2027-01-30', hasta: '2027-02-02' },
      { id: 'b', tipo: 'bloqueo', desde: '2027-02-02', hasta: '2027-02-04' },
    ] } })
    .mockResolvedValueOnce({ data: { items: [] } })
  renderPanel('/?mes=2027-02-01')
  await screen.findByRole('button', { name: /Reserva: 1 de febrero/ })
  expect(get.mock.calls[1][0]).toBe('/admin/reservas?cabanaId=c1&desde=2027-02-01&hasta=2027-03-01&limit=50')
  expect(screen.getAllByRole('button', { name: /Bloqueo:/ })).toHaveLength(2)
  expect(screen.getByRole('button', { name: /Libre: 4 de febrero/ })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }))
  await screen.findByText('No hay reservas ni bloqueos este mes.')
  expect(get.mock.calls[2][0]).toContain('desde=2027-03-01&hasta=2027-04-01')
})

it('pide confirmación antes de liberar fechas y permite volver sin cancelar', async () => {
  store.dispatch(login(session))
  // jsdom todavía no implementa el diálogo nativo.
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false }
  vi.spyOn(api, 'get').mockResolvedValue({ data: { reserva: {
    id: 'r', cabana: { nombre: 'El Sauce', lugar: 'Rancho' },
    estado: 'activa', tipo: 'reserva', desde: '2027-02-01', hasta: '2027-02-03', noches: 2,
  } } })
  const patch = vi.spyOn(api, 'patch').mockResolvedValue({})
  renderPanel('/reservas/r')
  const cancel = await screen.findByRole('button', { name: 'Cancelar reserva' })
  fireEvent.click(cancel)
  fireEvent.click(screen.getByRole('button', { name: 'Volver' }))
  expect(patch).not.toHaveBeenCalled()
  fireEvent.click(cancel)
  fireEvent.click(screen.getByRole('button', { name: 'Sí, cancelar reserva' }))
  await screen.findByText(/Reserva cancelada/)
  expect(patch).toHaveBeenCalledWith('/admin/reservas/r/cancelar')
  expect(screen.queryByRole('button', { name: 'Cancelar reserva' })).toBeNull()
})
