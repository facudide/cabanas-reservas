import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { joiResolver } from '@hookform/resolvers/joi'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import FormField from '../components/FormField'
import ErrorAlert from '../components/ErrorAlert'
import { api } from '../config/api.config'
import { getErrorMessage } from '../config/errors'
import { hoyEnUruguay, inicioMes } from '../utils/fechas'
import { reservaSchema } from '../validators/reserva'
import useAdminData from './useAdminData'
import LoadState from './LoadState'
import Rango from './Rango'

function Formulario({ cabanas = [], bloqueo, reserva }) {
  const [params] = useSearchParams()
  const [serverError, setServerError] = useState(null)
  const conflicto = serverError?.response?.status === 409
  const [revision, setRevision] = useState(0)
  const navigate = useNavigate()
  const elegida = cabanas.find((item) => item.id === params.get('cabanaId'))
  const fecha = params.get('desde')
  const mes = params.get('mes')
  const {
    register, handleSubmit, control, setValue,
    formState: { errors, isValid, isSubmitting, dirtyFields, isDirty },
  } = useForm({
    resolver: joiResolver(reservaSchema), mode: 'onChange', context: { reserva },
    defaultValues: {
      cabanaId: reserva?.cabana.id ?? elegida?.id ?? '',
      desde: reserva?.desde ?? (elegida && fecha && !reservaSchema.extract('desde').validate(fecha).error ? fecha : ''),
      hasta: reserva?.hasta ?? '',
      nombre: reserva?.cliente?.nombre ?? '',
      telefono: reserva?.cliente?.telefono ?? '',
      huespedes: reserva?.huespedes?.toString() ?? '',
      notas: reserva?.notas ?? '',
    },
  })
  const [cabanaId, desde, hasta] = useWatch({ control, name: ['cabanaId', 'desde', 'hasta'] })

  function elegirFechas(entrada, salida) {
    setServerError(null)
    setValue('desde', entrada, { shouldDirty: true, shouldValidate: true })
    setValue('hasta', salida, { shouldDirty: true, shouldValidate: true })
  }

  function guardar({ nombre, telefono, huespedes, desde, hasta, notas }) {
    if (conflicto) return
    const payload = reserva ? {} : { cabanaId, tipo: bloqueo ? 'bloqueo' : 'reserva' }
    if (!reserva || dirtyFields.desde) payload.desde = desde
    if (!reserva || dirtyFields.hasta) payload.hasta = hasta
    if (!reserva || dirtyFields.notas) payload.notas = notas
    if (!bloqueo && nombre && (dirtyFields.nombre || dirtyFields.telefono)) payload.cliente = { nombre, telefono }
    if (huespedes && dirtyFields.huespedes) payload.huespedes = huespedes
    setServerError(null)
    const request = reserva ? api.patch(`/admin/reservas/${reserva.id}`, payload) : api.post('/admin/reservas', payload)
    return request.then(({ data }) => {
      const query = new URLSearchParams({ cabanaId, mes: inicioMes(data.reserva.desde) })
      navigate(`/admin/reservas/${data.reserva.id}?${query}`, { replace: true })
    }).catch((error) => {
      if (error.response?.status === 409) setRevision((value) => value + 1)
      setServerError(error)
    })
  }

  return (
    <form onSubmit={handleSubmit(guardar)} noValidate>
      {reserva ? (
        <p>{reserva.cabana.lugar} · {reserva.cabana.nombre}</p>
      ) : (
        <FormField as="select" label="Cabaña" error={errors.cabanaId?.message}
          registration={register('cabanaId', { onChange: () => elegirFechas('', '') })}>
          <option value="">Elegí una cabaña</option>
          {cabanas.map((item) => (
            <option key={item.id} value={item.id}>{item.lugar.nombre} · {item.nombre}</option>
          ))}
        </FormField>
      )}
      {cabanaId && (
        <Rango key={`${cabanaId}-${revision}`} cabanaId={cabanaId} reservaId={reserva?.id}
          mesInicial={/^\d{4}-(0[1-9]|1[0-2])-01$/.test(mes) ? mes : hoyEnUruguay()}
          entrada={desde} salida={hasta} onChange={elegirFechas} />
      )}
      {!bloqueo && (
        <>
          <FormField label={reserva?.cliente ? 'Nombre del cliente' : 'Nombre del cliente (opcional)'}
            registration={register('nombre', { deps: ['telefono'] })} maxLength={100} error={errors.nombre?.message} />
          <FormField label="Teléfono (opcional)" type="tel" registration={register('telefono')}
            maxLength={30} error={errors.telefono?.message} />
        </>
      )}
      <FormField label={reserva?.huespedes ? 'Huéspedes' : 'Huéspedes (opcional)'} type="number" min="1" max="50"
        registration={register('huespedes')} error={errors.huespedes?.message} />
      <FormField as="textarea" label="Notas (opcional)" maxLength={500}
        registration={register('notas')} error={errors.notas?.message} />
      <ErrorAlert message={serverError && getErrorMessage(serverError)} />
      <button disabled={!isValid || isSubmitting || conflicto || (reserva && !isDirty)}>
        {isSubmitting ? 'Guardando…' : reserva ? 'Guardar cambios' : bloqueo ? 'Bloquear fechas' : 'Guardar reserva'}
      </button>
    </form>
  )
}

export function EditarReserva() {
  const { id } = useParams()
  const { search } = useLocation()
  const detalle = useAdminData(`/admin/reservas/${encodeURIComponent(id)}`)
  if (!detalle.data) return <LoadState {...detalle} />
  const { reserva } = detalle.data
  const bloqueo = reserva.tipo === 'bloqueo'
  return (
    <div className="stack">
      <Link className="back-link" to={`/admin/reservas/${reserva.id}${search}`}>← Volvé al detalle</Link>
      <h1>{bloqueo ? 'Editar bloqueo' : 'Editar reserva'}</h1>
      {reserva.estado === 'activa'
        ? <Formulario reserva={reserva} bloqueo={bloqueo} />
        : <p role="alert">No se puede editar después de cancelar.</p>}
    </div>
  )
}

export default function Marcar({ bloqueo = false }) {
  const lista = useAdminData('/admin/cabanas')
  if (!lista.data) return <LoadState {...lista} />
  const activas = lista.data.items.filter((item) => item.activa)

  return (
    <div className="stack">
      <h1>{bloqueo ? 'Bloquear fechas' : 'Marcar reserva'}</h1>
      {activas.length ? (
        <Formulario key={String(bloqueo)} cabanas={activas} bloqueo={bloqueo} />
      ) : <p>Primero activá o creá una cabaña en Lugares.</p>}
    </div>
  )
}
