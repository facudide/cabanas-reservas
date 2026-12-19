import { useEffect } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import Availability from '../components/Availability'
import Features from '../components/Features'
import Gallery from '../components/Gallery'
import PublicLoadState from '../components/PublicLoadState'
import usePublicGet from '../hooks/usePublicData'
import NotFound from './NotFound'

export default function Cabana() {
  const { slug } = useParams()
  const consulta = usePublicGet(`/cabanas/${encodeURIComponent(slug)}`)
  const { hash, key } = useLocation()

  // En un enlace directo, la sección recién existe cuando llega la cabaña.
  useEffect(() => {
    if (consulta.data && hash === '#disponibilidad') {
      const section = document.getElementById('disponibilidad')
      section?.scrollIntoView?.()
      section?.focus({ preventScroll: true })
    }
  }, [consulta.data, hash, key])

  if (consulta.status === 404) return <NotFound message={consulta.error} />
  if (!consulta.data) {
    return (
      <div className="wrap section">
        <PublicLoadState {...consulta}>Cargando la cabaña…</PublicLoadState>
      </div>
    )
  }

  const { message, cabana } = consulta.data
  if (!cabana) return <NotFound message={message} />

  const { lugar } = cabana

  return (
    <div className="wrap">
      <title>{`${cabana.nombre} | Pedacito de Pueblo`}</title>
      <Link className="text-link back" to={`/lugares/${lugar.slug}`}>
        <span aria-hidden="true">←</span> Volvé a {lugar.nombre}
      </Link>
      <article className="detail">
        <Gallery key={cabana.id} fotos={cabana.fotos} nombre={cabana.nombre} />
        <div>
          <p className="eyebrow">{lugar.nombre}</p>
          <h1>{cabana.nombre}</h1>
          <Features cabana={cabana} />
          <p>{cabana.descripcion}</p>
          {cabana.servicios.length > 0 && (
            <>
              <h2>Servicios</h2>
              <ul>
                {cabana.servicios.map((servicio) => <li key={servicio}>{servicio}</li>)}
              </ul>
            </>
          )}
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
