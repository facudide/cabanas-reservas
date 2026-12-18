import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { api } from '../config/api.config'
import { cabanaSchema, lugarSchema } from '../validators/catalogo'
import { reservaSchema } from '../validators/reserva'
import Catalogo, { Nuevo } from './Catalogo'
import Marcar from './Marcar'
import Fotos from './Fotos'

const lugar = { id: 'l1', nombre: 'Chacra', activo: true, orden: 0, fotos: [] }
const cabana = { id: 'c1', lugar, nombre: 'La Casona', activa: true, capacidad: 6, servicios: [], fotos: [] }

function cambiar(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

async function guardar(name) {
  const button = screen.getByRole('button', { name })
  await waitFor(() => expect(button.disabled).toBe(false))
  fireEvent.click(button)
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it.each([true, false])('marca fechas y permite corregir un conflicto sin perder los datos (bloqueo %s)', async (bloqueo) => {
  vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [cabana] } })
  const post = vi.spyOn(api, 'post').mockRejectedValue({
    response: { status: 409, data: { message: 'Esas fechas ya están ocupadas' } },
  })
  render(
    <MemoryRouter initialEntries={['/?cabanaId=c1&desde=2027-02-03']}>
      <Marcar bloqueo={bloqueo} />
    </MemoryRouter>,
  )
  await screen.findByLabelText('Salida')
  cambiar('Salida', '2027-02-05')
  if (bloqueo) {
    expect(screen.queryByLabelText(/Nombre del cliente/)).toBeNull()
  } else {
    cambiar(/Nombre del cliente/, 'Ana')
    cambiar(/Teléfono/, '099123456')
    cambiar(/Huéspedes/, '2')
  }
  await guardar(bloqueo ? 'Bloquear fechas' : 'Guardar reserva')
  expect((await screen.findByRole('alert')).textContent).toBe('Esas fechas ya están ocupadas')
  expect(screen.getByLabelText('Salida').value).toBe('2027-02-05')
  expect(post).toHaveBeenCalledWith('/admin/reservas', {
    desde: '2027-02-03', hasta: '2027-02-05', cabanaId: 'c1', notas: '',
    ...(bloqueo ? { tipo: 'bloqueo' } : {
      tipo: 'reserva', cliente: { nombre: 'Ana', telefono: '099123456' }, huespedes: 2,
    }),
  })
})

it('valida el rango real y permite una reserva sin cliente ni huéspedes', () => {
  const datos = { cabanaId: 'c1', desde: '2027-02-28', hasta: '2027-03-01' }
  expect(reservaSchema.validate(datos).error).toBeUndefined()
  for (const hasta of ['2027-02-27', '2027-02-28', '2027-02-29', '2027-02-31']) {
    expect(reservaSchema.validate({ ...datos, hasta }).error).toBeTruthy()
  }
  expect(reservaSchema.validate({ ...datos, telefono: '099123456' }).error).toBeTruthy()
})

it('valida límites y evita servicios repetidos', () => {
  expect(lugarSchema.validate({ nombre: 'Lugar', orden: -1 }).error).toBeTruthy()
  const datos = { nombre: 'Cabaña', capacidad: 2 }
  expect(cabanaSchema.validate({ ...datos, servicios: 'wifi, wifi' }).error).toBeTruthy()
  expect(cabanaSchema.validate({ ...datos, servicios: '' }).value.servicios).toEqual([])
  expect(cabanaSchema.validate({ ...datos, banos: 21 }).error).toBeTruthy()
  expect(cabanaSchema.validate({ ...datos, capacidad: 51 }).error).toBeTruthy()
})

it('incluye el lugar al crear la cabaña y convierte los servicios en una lista', async () => {
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { cabana } })
  render(
    <MemoryRouter initialEntries={['/lugares/l1/nueva']}>
      <Routes>
        <Route path="/lugares/:lugarId/nueva" element={<Nuevo cabana />} />
        <Route path="/admin/cabanas/c1" element={<p>Creada</p>} />
      </Routes>
    </MemoryRouter>,
  )
  cambiar('Nombre', 'La Casona')
  cambiar('Capacidad', '6')
  cambiar('Servicios separados por comas', 'wifi, parrillero')
  await guardar('Crear cabaña')
  await screen.findByText('Creada')
  expect(post).toHaveBeenCalledWith('/admin/cabanas', expect.objectContaining({
    nombre: 'La Casona', lugarId: 'l1', capacidad: 6, servicios: ['wifi', 'parrillero'],
  }))
})

it('edita la cabaña sin cambiar de lugar ni mandar el slug', async () => {
  vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [cabana] } })
  const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: { cabana: { ...cabana, nombre: 'La Casa' } } })
  render(
    <MemoryRouter initialEntries={['/c1']}>
      <Routes><Route path="/:id" element={<Catalogo cabana />} /></Routes>
    </MemoryRouter>,
  )
  await screen.findByLabelText('Nombre')
  cambiar('Nombre', 'La Casa')
  await guardar('Guardar cambios')
  await screen.findByText('Cambios guardados.')
  expect(patch).toHaveBeenCalledWith('/admin/cabanas/c1', { nombre: 'La Casa' })
})

it('valida y sube fotos con el campo multipart fotos', async () => {
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { lugar } })
  const onSaved = vi.fn()
  render(<MemoryRouter><Fotos item={lugar} base="/admin/lugares" onSaved={onSaved} /></MemoryRouter>)
  const input = screen.getByLabelText('Subir fotos')
  fireEvent.change(input, { target: { files: [new File(['a'], 'a.txt', { type: 'text/plain' })] } })
  expect(screen.getByRole('alert').textContent).toContain('JPG')
  expect(post).not.toHaveBeenCalled()
  const imagen = new File(['a'], 'frente.jpg', { type: 'image/jpeg' })
  fireEvent.change(input, { target: { files: [imagen] } })
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(lugar))
  expect(post.mock.calls[0][0]).toBe('/admin/lugares/l1/fotos')
  expect(post.mock.calls[0][1].getAll('fotos')).toEqual([imagen])
})

it('reordena todas las fotos con todos sus ids y manda el texto alternativo por separado', async () => {
  const fotos = ['a', 'b', 'c'].map((id) => ({ id, url: '/upload/foto.jpg', alt: id }))
  const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: { cabana } })
  const onSaved = vi.fn()
  render(
    <MemoryRouter>
      <Fotos item={{ ...cabana, fotos }} base="/admin/cabanas" cabana onSaved={onSaved} />
    </MemoryRouter>,
  )
  const primera = within(screen.getByRole('region', { name: 'Foto 1' }))
  fireEvent.click(primera.getByText('Mover después'))
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(cabana))
  expect(patch).toHaveBeenCalledWith('/admin/cabanas/c1/fotos/orden', { orden: ['b', 'a', 'c'] })
  fireEvent.change(primera.getByLabelText('Texto alternativo'), { target: { value: 'Fachada' } })
  const guardarTexto = primera.getByText('Guardar texto')
  await waitFor(() => expect(guardarTexto.disabled).toBe(false))
  fireEvent.click(guardarTexto)
  await waitFor(() => expect(patch).toHaveBeenCalledWith('/admin/cabanas/c1/fotos/a', { alt: 'Fachada' }))
})
