import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import Gallery from '../components/Gallery'
import { api } from '../config/api.config'
import { getCabana, getLugar, getLugares } from '../mocks/catalogo'
import { getDisponibilidad } from '../mocks/disponibilidad'

beforeEach(() => {
  vi.spyOn(api, 'get').mockImplementation(async (path, { params }) => {
    const [, recurso, slug, accion] = path.split('/')
    if (path === '/lugares') return { data: getLugares() }
    if (accion === 'disponibilidad') return { data: await getDisponibilidad(slug, params) }
    const data = recurso === 'lugares' ? getLugar(slug) : getCabana(slug)
    if (data.lugar || data.cabana) return { data }
    throw { response: { status: 404, data } }
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  cleanup()
  vi.unstubAllEnvs()
})

function renderPage(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

it('permite ir desde la portada hasta una cabaña y volver a su lugar', async () => {
  renderPage('/')
  await screen.findByRole('link', { name: 'Rancho del río' })
  const lugares = within(screen.getByRole('region', { name: 'Elegí tu lugar' })).getAllByRole('heading', { level: 3 })
  expect(lugares.map((item) => item.textContent)).toEqual(['Rancho del río', 'Chacra'])
  fireEvent.click(lugares[0])

  await screen.findByRole('heading', { level: 1, name: 'Rancho del río' })
  expect(screen.queryByRole('link', { name: 'La Casona' })).toBeNull()
  fireEvent.click(screen.getByRole('link', { name: 'Cabaña del Sauce' }))

  await screen.findByRole('heading', { level: 1, name: 'Cabaña del Sauce' })
  expect(screen.getByText('4 personas · 2 dormitorios · 1 baño')).toBeTruthy()
  expect(screen.getByText('parrillero')).toBeTruthy()
  expect(screen.queryByRole('form')).toBeNull()
  expect(screen.queryByText(/precio|UYU|reservar ahora/i)).toBeNull()

  fireEvent.click(screen.getByRole('link', { name: 'Volvé a Rancho del río' }))
  await screen.findByRole('heading', { level: 1, name: 'Rancho del río' })
})

it('muestra solo las cabañas de la Chacra y permite recorrer las fotos en ambos sentidos', async () => {
  renderPage('/lugares/chacra')
  const cards = within(await screen.findByRole('region', { name: 'Cabañas' }))
  expect(cards.getAllByRole('heading', { level: 3 }).map((item) => item.textContent)).toEqual(['La Casona', 'La Pradera'])
  fireEvent.click(cards.getByRole('link', { name: 'La Pradera' }))

  const gallery = within(await screen.findByRole('region', { name: 'Galería de fotos' }))
  const first = gallery.getByRole('img').src
  fireEvent.click(gallery.getByRole('button', { name: 'Foto siguiente' }))
  expect(gallery.getByRole('img').src).not.toBe(first)
  expect(gallery.getByRole('img').alt).toBe('Dormitorio de La Pradera')
  fireEvent.click(gallery.getByRole('button', { name: 'Foto anterior' }))
  expect(gallery.getByRole('img').src).toBe(first)
})

it('ordena las fotos y vuelve a la primera después de la última', () => {
  render(<Gallery fotos={[
    { id: 'b', orden: 1, url: '/b.webp', alt: 'Interior' },
    { id: 'a', orden: 0, url: '/a.webp', alt: 'Exterior' },
  ]} />)
  expect(screen.getByRole('img').alt).toBe('Exterior')
  fireEvent.click(screen.getByRole('button', { name: 'Foto anterior' }))
  expect(screen.getByRole('img').alt).toBe('Interior')
  fireEvent.click(screen.getByRole('button', { name: 'Foto siguiente' }))
  expect(screen.getByRole('img').alt).toBe('Exterior')
})

it('omite los controles de galería si hay una foto o ninguna', () => {
  const { rerender } = render(<Gallery fotos={[]} />)
  expect(screen.queryByRole('img')).toBeNull()
  expect(screen.queryByRole('button')).toBeNull()
  rerender(<Gallery fotos={[{ id: 'a', orden: 0, url: '/a.webp', alt: 'Fachada' }]} />)
  expect(screen.getByRole('img').alt).toBe('Fachada')
  expect(screen.queryByRole('button')).toBeNull()
})

it.each([
  ['/lugares/inexistente', 'Lugar no encontrado'],
  ['/cabanas/inexistente', 'Cabaña no encontrada'],
])('ofrece volver a la portada desde %s', async (path, message) => {
  renderPage(path)
  await screen.findByRole('heading', { name: message })
  fireEvent.click(screen.getByRole('link', { name: 'Volvé al inicio' }))
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Entre el río y el campo')
})

it('abre y cierra el menú y permite llegar a los pasos para reservar', async () => {
  renderPage('/')
  await screen.findByRole('combobox')
  const toggle = screen.getByRole('button', { name: 'Abrir menú' })
  fireEvent.click(toggle)
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  const link = screen.getByRole('link', { name: 'Cómo reservar' })
  fireEvent.keyDown(link, { key: 'Escape' })
  expect(document.activeElement).toBe(toggle)
  fireEvent.click(toggle)
  fireEvent.click(link)
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement.id).toBe('como-reservar')
})

it('permite cambiar de cabaña desde la portada sin conservar las fechas de la anterior', async () => {
  vi.stubEnv('VITE_WHATSAPP_NUMBER', '15550100123')
  renderPage('/')
  const panel = await screen.findByRole('region', { name: 'Cabaña del Sauce' })
  const botones = within(panel).getAllByRole('button', { pressed: false })
  fireEvent.click(botones.find((boton) => !boton.disabled))
  expect(within(panel).getByText('Borrar fechas')).toBeTruthy()

  const selector = screen.getByRole('combobox', { name: 'Elegí una cabaña' })
  fireEvent.change(selector, { target: { value: screen.getByRole('option', { name: 'La Pradera' }).value } })
  const nuevoPanel = await screen.findByRole('region', { name: 'La Pradera' })
  expect(within(nuevoPanel).queryByText('Borrar fechas')).toBeNull()
  expect(within(nuevoPanel).getByRole('button', { name: 'Consultar por WhatsApp' }).disabled).toBe(true)
  const consultas = screen.getAllByRole('link', { name: 'Consultar por WhatsApp' })
  expect(consultas).toHaveLength(2)
  consultas.forEach((link) => expect(link.href).toMatch(/^https:\/\/wa\.me\/15550100123\?text=/))
})

it.each([
  ['/', 'Cargando lugares…', 'Rancho del río'],
  ['/lugares/chacra', 'Cargando el lugar…', 'La Casona'],
  ['/cabanas/la-pradera', 'Cargando la cabaña…', 'La Pradera'],
])('muestra la carga, el error y el resultado del reintento en %s', async (path, carga, nombre) => {
  api.get.mockRejectedValueOnce({ response: { status: 503, data: { message: 'Servicio en mantenimiento' } } })
  renderPage(path)
  expect(screen.getByText(carga)).toBeTruthy()
  expect((await screen.findByRole('alert')).textContent).toBe('Servicio en mantenimiento')
  fireEvent.click(screen.getByText('Reintentar'))
  await screen.findByRole('heading', { name: nombre, level: path.startsWith('/cabanas/') ? 1 : 3 })
  expect(screen.queryByRole('alert')).toBeNull()
})

it('evita consultar cabañas o mostrar fotos de ejemplo cuando no hay lugares', async () => {
  api.get.mockResolvedValueOnce({ data: { items: [] } })
  renderPage('/')
  await screen.findByText('Todavía no hay lugares publicados.')
  expect(screen.queryByRole('img')).toBeNull()
  expect(screen.queryByRole('combobox')).toBeNull()
  expect(api.get).toHaveBeenCalledTimes(1)
})

it('permite consultar las otras cabañas si falla un lugar en la portada', async () => {
  api.get.mockResolvedValueOnce({ data: getLugares() })
    .mockRejectedValueOnce({ response: { status: 503, data: { message: 'Servicio en mantenimiento' } } })
  renderPage('/')
  expect((await screen.findByRole('alert')).textContent).toContain('Rancho del río')
  await screen.findByRole('region', { name: 'La Casona' })
  expect(screen.queryByRole('option', { name: 'Cabaña del Sauce' })).toBeNull()
  fireEvent.click(screen.getByText('Reintentar'))
  await screen.findByRole('option', { name: 'Cabaña del Sauce' })
})

it('muestra un lugar sin cabañas', async () => {
  api.get.mockResolvedValueOnce({ data: { ...getLugar('chacra'), cabanas: [] } })
  renderPage('/lugares/chacra')
  await screen.findByText('Todavía no hay cabañas publicadas en este lugar.')
  expect(screen.queryByRole('link', { name: 'La Casona' })).toBeNull()
})

it('deja consultar la disponibilidad de una cabaña sin fotos ni servicios', async () => {
  const { cabana } = getCabana('la-pradera')
  api.get.mockResolvedValueOnce({ data: { cabana: { ...cabana, fotos: [], servicios: [] } } })
  renderPage('/cabanas/la-pradera')
  await screen.findByText('Todavía no hay fotos de esta cabaña.')
  expect(screen.queryByRole('heading', { name: 'Servicios' })).toBeNull()
  await screen.findByRole('region', { name: 'La Pradera' })
})

it('usa la primera foto ordenada de Cloudinary para la portada y las tarjetas', async () => {
  const { lugar } = getLugar('chacra')
  const base = 'https://res.cloudinary.com/pueblo/image/upload/'
  const fotos = [
    { orden: 1, url: base + 'v2/sala.jpg', alt: 'Sala' },
    { orden: 0, url: base + 'v1/parque.jpg', alt: 'Parque de la Chacra' },
  ]
  api.get.mockResolvedValueOnce({ data: { items: [{ ...lugar, fotos }] } })
  renderPage('/')
  const [portada, tarjeta] = await screen.findAllByAltText('Parque de la Chacra')
  expect(portada.src).toBe(base + 'f_auto,q_auto,w_1600/v1/parque.jpg')
  expect(tarjeta.src).toBe(base + 'f_auto,q_auto,w_800/v1/parque.jpg')
  expect([portada.width, portada.height, portada.getAttribute('loading')]).toEqual([1600, 900, 'eager'])
  expect([tarjeta.width, tarjeta.height, tarjeta.getAttribute('loading')]).toEqual([800, 600, 'lazy'])
})

it('enfoca la disponibilidad al abrir el enlace directo antes de que llegue la cabaña', async () => {
  renderPage('/cabanas/la-pradera#disponibilidad')
  await screen.findByRole('region', { name: 'La Pradera' })
  expect(document.activeElement.id).toBe('disponibilidad')
})
