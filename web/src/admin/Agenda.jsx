import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import MonthGrid from '../components/MonthGrid'
import { fechaCorta, hoyEnUruguay, inicioMes } from '../utils/fechas'
import LoadState from './LoadState'
import useAdminData from './useAdminData'

function Mes({ cabana, mes, onChange }) {
  const navigate = useNavigate()
  // En una cabaña hay a lo sumo una estadía activa por noche del mes.
  const query = new URLSearchParams({ cabanaId: cabana.id, desde: mes, hasta: inicioMes(mes, 1), limit: 50 })
  const agenda = useAdminData(`/admin/reservas?${query}`)
  const volver = new URLSearchParams({ cabanaId: cabana.id, mes })
  const detalle = (id) => `/admin/reservas/${id}?${volver}`

  if (!agenda.data) return <LoadState {...agenda} />
  const { items } = agenda.data

  function renderDay(fecha, label) {
    const reserva = items.find((item) => item.desde <= fecha && fecha < item.hasta)
    if (!reserva) return {
      'aria-label': `Libre: ${label}`,
      disabled: !cabana.activa,
      onClick: () => navigate(`/admin/marcar?${volver}&desde=${fecha}`),
    }
    return {
      'aria-label': `${reserva.tipo === 'bloqueo' ? 'Bloqueo' : 'Reserva'}: ${label}`,
      className: reserva.tipo === 'bloqueo' ? 'occupied' : 'endpoint',
      onClick: () => navigate(detalle(reserva.id)),
    }
  }

  return (
    <>
      <div className="admin-panel month">
        <MonthGrid mes={mes} hoy={hoyEnUruguay()} onChange={onChange} renderDay={renderDay} />
        <div className="calendar-key">
          <span>Libre</span><span className="reserved">Reserva</span><span className="occupied">Bloqueo</span>
        </div>
      </div>
      <h2>Movimientos del mes</h2>
      {items.length === 0 && <p>No hay reservas ni bloqueos este mes.</p>}
      {items.map((item) => (
        <Link className="admin-row" key={item.id} to={detalle(item.id)}>
          <span>
            <strong>{item.tipo === 'bloqueo' ? 'Bloqueo' : item.cliente?.nombre || 'Reserva'}</strong>
            <span>{fechaCorta(item.desde)} – {fechaCorta(item.hasta)}</span>
          </span>
          <span aria-hidden="true">→</span>
        </Link>
      ))}
    </>
  )
}

export default function Agenda() {
  const [params, setParams] = useSearchParams()
  const cabanas = useAdminData('/admin/cabanas')
  const month = params.get('mes')
  const mes = /^\d{4}-(0[1-9]|1[0-2])-01$/.test(month) ? month : inicioMes(hoyEnUruguay())

  if (!cabanas.data) return <LoadState {...cabanas} />
  const { items } = cabanas.data
  const cabana = items.find(({ id }) => id === params.get('cabanaId')) ?? items[0]

  return (
    <div className="stack">
      <h1>Agenda</h1>
      {cabana ? (
        <>
          <label>Cabaña
            <select value={cabana.id} onChange={(e) => setParams({ cabanaId: e.target.value, mes }, { replace: true })}>
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.lugar.nombre} · {item.nombre}{item.activa ? '' : ' (inactiva)'}
                </option>
              ))}
            </select>
          </label>
          <Mes cabana={cabana} mes={mes}
            onChange={(mes) => setParams({ cabanaId: cabana.id, mes }, { replace: true })} />
        </>
      ) : <p>Todavía no hay cabañas.</p>}
    </div>
  )
}
