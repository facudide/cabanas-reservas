import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import Availability from './Availability'
import { api } from '../config/api.config'
import { getDisponibilidad } from '../mocks/disponibilidad'
import { getCabana } from '../mocks/catalogo'

const { cabana } = getCabana('cabana-del-sauce')

beforeEach(() => {
  vi.spyOn(api, 'get').mockImplementation(async (path, { params }) => ({
    data: await getDisponibilidad(path.split('/')[2], params),
  }))
  vi.useFakeTimers({ toFake: ['Date'] })
  // En Uruguay todavía es 28 de febrero de un año bisiesto.
  vi.setSystemTime(new Date('2028-02-29T01:00:00Z'))
  vi.stubEnv('VITE_WHATSAPP_NUMBER', '15550100123')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

async function mostrarCalendario() {
  render(<Availability cabana={cabana} />)
  await screen.findByRole('button', { name: 'Mes siguiente' })
}

function dia(numero, mes = 'febrero') {
  return screen.getByRole('button', { name: new RegExp(`^(Ocupado: )?${numero} de ${mes} de 2028`) })
}

it('pide hasta 12 meses de la cabaña y no permite elegir días pasados ni una estadía vacía', async () => {
  await mostrarCalendario()
  expect(api.get).toHaveBeenCalledWith(`/cabanas/${cabana.id}/disponibilidad`, {
    params: { desde: '2028-02-28', hasta: '2029-02-28' }, signal: expect.any(AbortSignal),
  })
  expect(screen.getByRole('button', { name: 'Mes anterior' }).disabled).toBe(true)
  expect(dia(27).disabled).toBe(true)
  expect(dia(28).disabled).toBe(false)
  fireEvent.click(dia(28))
  fireEvent.click(dia(28))
  expect(screen.getByRole('button', { name: 'Consultar por WhatsApp' }).disabled).toBe(true)
  expect(screen.queryByRole('link')).toBeNull()
})

it('permite salir al empezar otra estadía y entrar cuando termina, sin saltar noches ocupadas', async () => {
  api.get.mockResolvedValue({ data: {
    message: 'Disponibilidad',
    ocupado: [{ desde: '2028-03-01', hasta: '2028-03-04' }],
  } })
  await mostrarCalendario()
  fireEvent.click(dia(29))
  fireEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }))
  expect(dia(2, 'marzo').disabled).toBe(true)
  expect(dia(4, 'marzo').disabled).toBe(true)
  fireEvent.click(dia(4, 'marzo'))
  expect(screen.queryByRole('link')).toBeNull()

  fireEvent.click(dia(1, 'marzo'))
  const link = screen.getByRole('link', { name: 'Consultar por WhatsApp' })
  const url = new URL(link.href)
  expect(url.origin + url.pathname).toBe('https://wa.me/15550100123')
  expect(url.searchParams.get('text')).toContain('Cabaña del Sauce (Rancho del río) del 29/02/2028 al 01/03/2028')

  fireEvent.click(screen.getByRole('button', { name: 'Borrar fechas' }))
  expect(screen.queryByRole('link')).toBeNull()
  expect(dia(1, 'marzo').disabled).toBe(true)
  expect(dia(3, 'marzo').disabled).toBe(true)
  fireEvent.click(dia(4, 'marzo'))
  fireEvent.click(dia(5, 'marzo'))
  expect(decodeURIComponent(screen.getByRole('link').href)).toContain('04/03/2028 al 05/03/2028')
})

it('no salta un bloqueo que quedó en el mes anterior', async () => {
  api.get.mockResolvedValue({ data: {
    message: 'Disponibilidad',
    ocupado: [{ desde: '2028-02-29', hasta: '2028-03-01' }],
  } })
  await mostrarCalendario()
  fireEvent.click(dia(28))
  fireEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }))
  expect(dia(1, 'marzo').disabled).toBe(true)
  expect(screen.queryByRole('link')).toBeNull()
})

it('mantiene el calendario cuando falta el número y evita armar un enlace inválido', async () => {
  vi.stubEnv('VITE_WHATSAPP_NUMBER', '')
  await mostrarCalendario()
  fireEvent.click(dia(28))
  fireEvent.click(dia(29))
  expect(screen.getByText('29/02/2028')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Consultar por WhatsApp' }).disabled).toBe(true)
  expect(screen.queryByRole('link')).toBeNull()
  expect(screen.getByRole('status').textContent).toContain('todavía no está disponible')
})

it('no muestra días libres si falla la consulta', async () => {
  api.get.mockRejectedValueOnce({
    response: { data: { message: 'No se pudo consultar la disponibilidad' } },
  })
  render(<Availability cabana={cabana} />)
  expect((await screen.findByRole('alert')).textContent).toBe('No se pudo consultar la disponibilidad')
  expect(screen.queryByRole('button', { name: 'Mes siguiente' })).toBeNull()
  fireEvent.click(screen.getByText('Reintentar'))
  await screen.findByRole('button', { name: 'Mes siguiente' })
})

it('limita la consulta a 12 meses aunque hoy sea 29 de febrero', async () => {
  vi.setSystemTime(new Date('2028-02-29T15:00:00Z'))
  await mostrarCalendario()
  expect(api.get).toHaveBeenCalledWith(`/cabanas/${cabana.id}/disponibilidad`, {
    params: { desde: '2028-02-29', hasta: '2029-02-28' }, signal: expect.any(AbortSignal),
  })
})

it('el mock devuelve solo los rangos que tocan la ventana solicitada', async () => {
  const ventana = { desde: '2028-03-08', hasta: '2028-03-19' }
  const { ocupado } = await getDisponibilidad(cabana.id, ventana)
  expect(ocupado).toEqual([{ desde: '2028-03-06', hasta: '2028-03-09' }])
})

it('una lista vacía significa que todas las noches de la ventana están libres', async () => {
  api.get.mockResolvedValueOnce({ data: { ocupado: [] } })
  render(<Availability cabana={cabana} />)
  expect(screen.getByRole('status').textContent).toContain('Cargando disponibilidad')
  await screen.findByRole('button', { name: 'Mes siguiente' })
  fireEvent.click(dia(28))
  fireEvent.click(dia(29))
  expect(screen.getByRole('link', { name: 'Consultar por WhatsApp' })).toBeTruthy()
})
