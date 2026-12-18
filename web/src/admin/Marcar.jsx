import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { joiResolver } from '@hookform/resolvers/joi'
import { useNavigate, useSearchParams } from 'react-router-dom'
import FormField from '../components/FormField'
import ErrorAlert from '../components/ErrorAlert'
import { api } from '../config/api.config'
import { getErrorMessage } from '../config/errors'
import { inicioMes } from '../utils/fechas'
import { reservaSchema } from '../validators/reserva'
import useAdminData from './useAdminData'
import LoadState from './LoadState'

function Formulario({ cabanas, bloqueo }) {
  const [params] = useSearchParams()
  const [serverError, setServerError] = useState('')
  const navigate = useNavigate()
  const elegida = cabanas.find((item) => item.id === params.get('cabanaId'))
  const { register, handleSubmit, formState: { errors, isValid, isSubmitting } } = useForm({
    resolver: joiResolver(reservaSchema), mode: 'onChange',
    defaultValues: { cabanaId: elegida?.id ?? '', desde: params.get('desde') ?? '' },
  })

  function guardar({ nombre, telefono, huespedes, ...datos }) {
    const payload = { ...datos, tipo: bloqueo ? 'bloqueo' : 'reserva' }
    if (!bloqueo && nombre) payload.cliente = { nombre, telefono }
    if (!bloqueo && huespedes) payload.huespedes = huespedes
    setServerError('')
    return api.post('/admin/reservas', payload)
      .then(({ data }) => {
        const query = new URLSearchParams({ cabanaId: datos.cabanaId, mes: inicioMes(datos.desde) })
        navigate(`/admin/reservas/${data.reserva.id}?${query}`, { replace: true })
      })
      .catch((error) => setServerError(getErrorMessage(error)))
  }

  return (
    <form onSubmit={handleSubmit(guardar)} noValidate>
      <FormField as="select" label="Cabaña" registration={register('cabanaId')} error={errors.cabanaId?.message}>
        <option value="">Elegí una cabaña</option>
        {cabanas.map((item) => (
          <option key={item.id} value={item.id}>{item.lugar.nombre} · {item.nombre}</option>
        ))}
      </FormField>
      <FormField type="date" label="Entrada" registration={register('desde', { deps: ['hasta'] })}
        error={errors.desde?.message} />
      <FormField type="date" label="Salida" registration={register('hasta')} error={errors.hasta?.message} />
      <p>La noche de salida queda libre.</p>
      {!bloqueo && (
        <>
          <FormField label="Nombre del cliente (opcional)" registration={register('nombre', { deps: ['telefono'] })}
            maxLength={100} error={errors.nombre?.message} />
          <FormField label="Teléfono (opcional)" type="tel" registration={register('telefono')}
            maxLength={30} error={errors.telefono?.message} />
          <FormField label="Huéspedes (opcional)" type="number" min="1" max="50"
            registration={register('huespedes')} error={errors.huespedes?.message} />
        </>
      )}
      <FormField as="textarea" label="Notas (opcional)" maxLength={500}
        registration={register('notas')} error={errors.notas?.message} />
      <ErrorAlert message={serverError} />
      <button disabled={!isValid || isSubmitting}>
        {isSubmitting ? 'Guardando…' : bloqueo ? 'Bloquear fechas' : 'Guardar reserva'}
      </button>
    </form>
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
