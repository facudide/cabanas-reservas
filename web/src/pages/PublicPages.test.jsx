import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import Gallery from '../components/Gallery'

afterEach(cleanup)

function renderPage(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

it('permite ir desde la portada hasta una cabaña y volver a su lugar', () => {
  renderPage('/')
  const lugares = screen.getAllByRole('heading', { level: 2 })
  expect(lugares.map((item) => item.textContent)).toEqual(['Rancho del río', 'Chacra'])
  fireEvent.click(lugares[0])

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Rancho del río')
  expect(screen.queryByRole('link', { name: 'La Casona' })).toBeNull()
  fireEvent.click(screen.getByRole('link', { name: 'Cabaña del Sauce' }))

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Cabaña del Sauce')
  expect(screen.getByText('4 personas · 2 dormitorios · 1 baño')).toBeTruthy()
  expect(screen.getByText('parrillero')).toBeTruthy()
  expect(screen.queryByRole('form')).toBeNull()
  expect(screen.queryByText(/precio|UYU|reservar/i)).toBeNull()

  fireEvent.click(screen.getByRole('link', { name: 'Volvé a Rancho del río' }))
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Rancho del río')
})

it('muestra solo las cabañas de la Chacra y permite recorrer las fotos en ambos sentidos', () => {
  renderPage('/lugares/chacra')
  const cards = within(screen.getByRole('region', { name: 'Cabañas' }))
  expect(cards.getAllByRole('heading').map((item) => item.textContent)).toEqual(['La Casona', 'La Pradera'])
  fireEvent.click(cards.getByRole('link', { name: 'La Pradera' }))

  const gallery = within(screen.getByRole('region', { name: 'Galería de fotos' }))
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
])('ofrece volver a la portada desde %s', (path, message) => {
  renderPage(path)
  expect(screen.getByRole('heading').textContent).toBe(message)
  fireEvent.click(screen.getByRole('link', { name: 'Volvé al inicio' }))
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Elegí tu lugar')
})
