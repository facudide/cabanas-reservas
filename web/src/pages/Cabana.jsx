import { Link, useParams } from 'react-router-dom'
import Availability from '../components/Availability'
import Gallery from '../components/Gallery'
import { getCabana } from '../mocks/catalogo'
import NotFound from './NotFound'

export default function Cabana() {
  const { slug } = useParams()
  const { message, cabana } = getCabana(slug)
  if (!cabana) return <NotFound message={message} />

  const { lugar, capacidad, dormitorios, banos } = cabana

  return (
    <>
      <title>{`${cabana.nombre} | Pedacito de Pueblo`}</title>
      <Link className="back" to={`/lugares/${lugar.slug}`}>
        <span aria-hidden="true">←</span> Volvé a {lugar.nombre}
      </Link>
      <article className="detail">
        <Gallery key={cabana.id} fotos={cabana.fotos} />
        <div>
          <h1>{cabana.nombre}</h1>
          <p className="features">
            {capacidad} {capacidad === 1 ? 'persona' : 'personas'} · {' '}
            {dormitorios} {dormitorios === 1 ? 'dormitorio' : 'dormitorios'} · {' '}
            {banos} {banos === 1 ? 'baño' : 'baños'}
          </p>
          <p>{cabana.descripcion}</p>
          <h2>Servicios</h2>
          <ul>
            {cabana.servicios.map((servicio) => <li key={servicio}>{servicio}</li>)}
          </ul>
        </div>
      </article>
      <Availability key={cabana.id} cabana={cabana} />
    </>
  )
}
