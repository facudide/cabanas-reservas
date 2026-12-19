import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import ErrorAlert from '../components/ErrorAlert'
import { api } from '../config/api.config'
import { getErrorMessage } from '../config/errors'
import { fechaCorta } from '../utils/fechas'
import Confirm from './Confirm'
import LoadState from './LoadState'
import useAdminData from './useAdminData'

function Detalle({ reserva }) {
  const { search } = useLocation()
  const [confirm, setConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')
  const [cancelada, setCancelada] = useState(reserva.estado === 'cancelada')
  const { cabana, desde, hasta, noches, cliente, huespedes, notas } = reserva
  const bloqueo = reserva.tipo === 'bloqueo'
  const accion = bloqueo ? 'Cancelar bloqueo' : 'Cancelar reserva'

  function cancelar() {
    setConfirm(false)
    setLoading(true)
    setServerError('')
    api.patch(`/admin/reservas/${reserva.id}/cancelar`)
      .then(() => setCancelada(true))
      .catch((error) => setServerError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  return (
    <>
      <h1>{bloqueo ? 'Bloqueo' : 'Reserva'}</h1>
      <section className="admin-panel stack">
        <p className="eyebrow">{cabana.lugar}</p>
        <h2>{cabana.nombre}</h2>
        <p>{fechaCorta(desde)} – {fechaCorta(hasta)} · {noches} {noches === 1 ? 'noche' : 'noches'}</p>
        {cliente && <p>{cliente.nombre} {cliente.telefono}</p>}
        {huespedes && <p>{huespedes} {huespedes === 1 ? 'huésped' : 'huéspedes'}</p>}
        {notas && <p className="notes">{notas}</p>}
      </section>
      <ErrorAlert message={serverError} />
      {cancelada ? (
        <p role="status">{bloqueo ? 'Bloqueo cancelado.' : 'Reserva cancelada.'} Las fechas quedaron libres.</p>
      ) : (
        <>
          {!loading && (
            <Link className="action" to={`editar${search}`}>
              {bloqueo ? 'Editar bloqueo' : 'Editar reserva'}
            </Link>
          )}
          <button className="dark" disabled={loading} onClick={() => setConfirm(true)}>
            {loading ? 'Cancelando…' : accion}
          </button>
        </>
      )}
      {confirm && (
        <Confirm title={`¿${accion}?`} action={`Sí, ${accion.toLowerCase()}`}
          onClose={() => setConfirm(false)} onConfirm={cancelar}>
          Se liberan las fechas del {fechaCorta(desde)} al {fechaCorta(hasta)} en {cabana.nombre}.
        </Confirm>
      )}
    </>
  )
}

export default function Reserva() {
  const { id } = useParams()
  const { search } = useLocation()
  const detalle = useAdminData(`/admin/reservas/${encodeURIComponent(id)}`)

  return (
    <div className="stack">
      <Link className="back-link" to={`/admin${search}`}>← Volvé a la agenda</Link>
      {detalle.data ? <Detalle reserva={detalle.data.reserva} /> : <LoadState {...detalle} />}
    </div>
  )
}
