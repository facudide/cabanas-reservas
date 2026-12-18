import { Link, useParams } from 'react-router-dom'
import Availability from '../components/Availability'
import Features from '../components/Features'
import Gallery from '../components/Gallery'
import { getCabana } from '../mocks/catalogo'
import NotFound from './NotFound'

export default function Cabana() {
  const { slug } = useParams()
  const { message, cabana } = getCabana(slug)
  if (!cabana) return <NotFound message={message} />

  const { lugar } = cabana

  return (
    <div className="wrap">
      <title>{`${cabana.nombre} | Pedacito de Pueblo`}</title>
      <Link className="text-link back" to={`/lugares/${lugar.slug}`}>
        <span aria-hidden="true">←</span> Volvé a {lugar.nombre}
      </Link>
      <article className="detail">
        <Gallery key={cabana.id} fotos={cabana.fotos} />
        <div>
          <p className="eyebrow">{lugar.nombre}</p>
          <h1>{cabana.nombre}</h1>
          <Features cabana={cabana} />
          <p>{cabana.descripcion}</p>
          <h2>Servicios</h2>
          <ul>
            {cabana.servicios.map((servicio) => <li key={servicio}>{servicio}</li>)}
          </ul>
          <Link className="text-link" to="#disponibilidad">Ver disponibilidad ↓</Link>
        </div>
      </article>
      <section id="disponibilidad" className="section" tabIndex={-1}>
        <p className="eyebrow">Elegí tus fechas</p>
        <h2>Disponibilidad</h2>
        <Availability key={cabana.id} cabana={cabana} />
      </section>
    </div>
  )
}
