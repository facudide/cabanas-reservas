import { Link } from 'react-router-dom'

export default function Card({ item, to }) {
  const [foto] = [...item.fotos].sort((a, b) => a.orden - b.orden)

  return (
    <Link className="card" to={to} aria-label={item.nombre}>
      {foto && <img src={foto.url} alt={foto.alt} />}
      <div className="card-info">
        <div>
          <h2>{item.nombre}</h2>
          <p>{item.descripcionCorta}</p>
          {item.capacidad && <p>Hasta {item.capacidad} personas</p>}
        </div>
        <span className="arrow" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12h16m-7-7 7 7-7 7" />
          </svg>
        </span>
      </div>
    </Link>
  )
}
