import { Link } from 'react-router-dom'
import useAdminData from './useAdminData'
import LoadState from './LoadState'

function Lista({ items, cabanas = false }) {
  return items.map((item) => (
    <Link key={item.id} className="admin-row" to={`/admin/${cabanas ? 'cabanas' : 'lugares'}/${item.id}`}>
      <span>
        <strong>{item.nombre}</strong>
        <span>{(cabanas ? item.activa : item.activo) ? 'Visible' : 'Oculto'} · Fotos ({item.fotos.length})</span>
      </span>
      <span aria-hidden="true">→</span>
    </Link>
  ))
}

export function Cabanas({ lugarId }) {
  const lista = useAdminData(`/admin/cabanas?lugarId=${lugarId}`)
  if (!lista.data) return <LoadState {...lista} />

  return (
    <section className="stack">
      <h2>Cabañas</h2>
      <Lista items={lista.data.items} cabanas />
      <Link className="action" to={`/admin/lugares/${lugarId}/cabanas/nueva`}>Agregar cabaña</Link>
    </section>
  )
}

export default function Lugares() {
  const lista = useAdminData('/admin/lugares')
  if (!lista.data) return <LoadState {...lista} />

  return (
    <div className="stack">
      <h1>Lugares</h1>
      <p>Elegí un lugar para editar los datos, las cabañas y las fotos.</p>
      <Lista items={lista.data.items} />
      <Link className="action" to="/admin/lugares/nuevo">Agregar lugar</Link>
    </div>
  )
}
