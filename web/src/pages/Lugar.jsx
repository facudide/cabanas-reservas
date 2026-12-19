import { Link, useParams } from 'react-router-dom'
import Card from '../components/Card'
import PublicLoadState from '../components/PublicLoadState'
import usePublicGet from '../hooks/usePublicData'
import NotFound from './NotFound'

export default function Lugar() {
  const { slug } = useParams()
  const consulta = usePublicGet(`/lugares/${encodeURIComponent(slug)}`)
  if (consulta.status === 404) return <NotFound message={consulta.error} />
  if (!consulta.data) {
    return (
      <div className="wrap section">
        <PublicLoadState {...consulta}>Cargando el lugar…</PublicLoadState>
      </div>
    )
  }

  const { message, lugar, cabanas } = consulta.data
  if (!lugar) return <NotFound message={message} />

  return (
    <div className="wrap">
      <title>{`${lugar.nombre} | Pedacito de Pueblo`}</title>
      <Link className="text-link back" to="/#lugares">← Los lugares</Link>
      <header className="intro">
        <p className="eyebrow">San Gregorio de Polanco · Uruguay</p>
        <h1>{lugar.nombre}</h1>
        <p>{lugar.descripcion}</p>
        <p>{lugar.ubicacion}</p>
      </header>
      <section className="section" aria-label="Cabañas">
        <h2>Las cabañas</h2>
        <div className="cards">
          {cabanas.map((cabana) => (
            <Card key={cabana.id} item={cabana} to={`/cabanas/${cabana.slug}`} label={lugar.nombre} />
          ))}
          {!cabanas.length && <p>Todavía no hay cabañas publicadas en este lugar.</p>}
        </div>
      </section>
    </div>
  )
}
