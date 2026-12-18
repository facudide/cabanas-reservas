import { useParams } from 'react-router-dom'
import Card from '../components/Card'
import { getLugar } from '../mocks/catalogo'
import NotFound from './NotFound'

export default function Lugar() {
  const { slug } = useParams()
  const { message, lugar, cabanas } = getLugar(slug)
  if (!lugar) return <NotFound message={message} />

  return (
    <>
      <title>{`${lugar.nombre} | Pedacito de Pueblo`}</title>
      <header className="intro">
        <h1>{lugar.nombre}</h1>
        <p>{lugar.descripcion}</p>
        <p className="location">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.6" aria-hidden="true">
            <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          {lugar.ubicacion}
        </p>
      </header>
      <section className="cards" aria-label="Cabañas">
        {cabanas.map((cabana) => (
          <Card key={cabana.id} item={cabana} to={`/cabanas/${cabana.slug}`} />
        ))}
        {!cabanas.length && <p>Todavía no hay cabañas publicadas en este lugar.</p>}
      </section>
    </>
  )
}
