import { Link } from 'react-router-dom'
import Features from './Features'
import Photo from './Photo'

export default function Card({ item, to, label }) {
  const [foto] = [...item.fotos].sort((a, b) => a.orden - b.orden)

  return (
    <Link className="card" to={to} aria-label={item.nombre}>
      <Photo foto={foto} description={`Foto de ${item.nombre}`} />
      <p className="eyebrow">{label}</p>
      <h3>{item.nombre}</h3>
      {item.lugar && <Features cabana={item} />}
      <p>{item.descripcionCorta}</p>
      <span className="text-link">
        {item.lugar ? 'Ver cabaña y disponibilidad' : 'Ver cabañas y disponibilidad'}
        <span aria-hidden="true"> →</span>
      </span>
    </Link>
  )
}
