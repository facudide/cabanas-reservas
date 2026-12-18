import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { joiResolver } from '@hookform/resolvers/joi'
import { cabanaSchema, lugarSchema } from '../validators/catalogo'
import { api } from '../config/api.config'
import { getErrorMessage } from '../config/errors'
import ErrorAlert from '../components/ErrorAlert'
import FormField from '../components/FormField'
import { Cabanas } from './Lugares'
import Confirm from './Confirm'
import Fotos from './Fotos'
import useAdminData from './useAdminData'
import LoadState from './LoadState'

function valoresIniciales(item, cabana) {
  return {
    nombre: item?.nombre ?? '',
    descripcionCorta: item?.descripcionCorta ?? '',
    descripcion: item?.descripcion ?? '',
    ...(cabana ? {
      capacidad: item?.capacidad ?? '',
      dormitorios: item?.dormitorios ?? 1,
      banos: item?.banos ?? 1,
      servicios: item?.servicios.join(', ') ?? '',
    } : { ubicacion: item?.ubicacion ?? '', orden: item?.orden ?? 0 }),
  }
}

function Datos({ item, cabana, base, lugarId, onSaved }) {
  const [serverError, setServerError] = useState('')
  const [saved, setSaved] = useState(false)
  const navigate = useNavigate()
  const { register, handleSubmit, reset, formState: { errors, isValid, isSubmitting, isDirty, dirtyFields } } = useForm({
    mode: 'onChange',
    resolver: joiResolver(cabana ? cabanaSchema : lugarSchema),
    defaultValues: valoresIniciales(item, cabana),
  })

  function guardar(datos) {
    setServerError('')
    setSaved(false)
    // Otro administrador puede haber editado los demás campos en paralelo.
    const cambios = Object.fromEntries(Object.entries(datos).filter(([campo]) => dirtyFields[campo]))
    const request = item
      ? api.patch(`${base}/${item.id}`, cambios)
      : api.post(base, cabana ? { ...datos, lugarId } : datos)
    return request.then(({ data }) => {
      const actual = cabana ? data.cabana : data.lugar
      if (!item) {
        navigate(`${base}/${actual.id}`, { replace: true })
        return
      }
      onSaved(actual)
      reset(valoresIniciales(actual, cabana))
      setSaved(true)
    }).catch((error) => setServerError(getErrorMessage(error)))
  }

  return (
    <form onSubmit={handleSubmit(guardar)} noValidate>
      <FormField label="Nombre" maxLength={100} registration={register('nombre')} error={errors.nombre?.message} />
      <FormField label="Descripción corta" as="textarea" maxLength={160}
        registration={register('descripcionCorta')} error={errors.descripcionCorta?.message} />
      <FormField label="Descripción" as="textarea" rows={5} maxLength={5000}
        registration={register('descripcion')} error={errors.descripcion?.message} />
      {cabana ? (
        <>
          <FormField label="Capacidad" type="number" min="1" max="50"
            registration={register('capacidad')} error={errors.capacidad?.message} />
          <FormField label="Dormitorios" type="number" min="0" max="20"
            registration={register('dormitorios')} error={errors.dormitorios?.message} />
          <FormField label="Baños" type="number" min="0" max="20"
            registration={register('banos')} error={errors.banos?.message} />
          <FormField label="Servicios separados por comas" as="textarea"
            registration={register('servicios')} error={errors.servicios?.message} />
        </>
      ) : (
        <>
          <FormField label="Ubicación" as="textarea" maxLength={500}
            registration={register('ubicacion')} error={errors.ubicacion?.message} />
          <FormField label="Orden" type="number" min="0" registration={register('orden')} error={errors.orden?.message} />
        </>
      )}
      <ErrorAlert message={serverError} />
      {saved && !isDirty && <p role="status">Cambios guardados.</p>}
      <button disabled={!isValid || isSubmitting || (item && !isDirty)}>
        {isSubmitting ? 'Guardando…' : item ? 'Guardar cambios' : cabana ? 'Crear cabaña' : 'Crear lugar'}
      </button>
    </form>
  )
}

function Visibilidad({ item, cabana, base, onSaved }) {
  const [confirm, setConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')
  const field = cabana ? 'activa' : 'activo'
  const visible = item[field]
  const label = `${visible ? 'Desactivar' : 'Activar'} ${cabana ? 'cabaña' : 'lugar'}`

  function cambiar() {
    setConfirm(false)
    setLoading(true)
    setServerError('')
    api.patch(`${base}/${item.id}`, { [field]: !visible })
      .then(({ data }) => onSaved(cabana ? data.cabana : data.lugar))
      .catch((error) => setServerError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  return (
    <div className="stack">
      <ErrorAlert message={serverError} />
      <button className="dark" disabled={loading} onClick={() => setConfirm(true)}>{label}</button>
      {confirm && (
        <Confirm title={`¿${label}?`} action={label} onConfirm={cambiar} onClose={() => setConfirm(false)}>
          {item.nombre} {visible ? 'dejará de aparecer' : 'volverá a aparecer'} en la web. Las reservas se conservan.
        </Confirm>
      )}
    </div>
  )
}

function Editor({ inicial, cabana, fotos }) {
  const [item, setItem] = useState(inicial)
  const base = cabana ? '/admin/cabanas' : '/admin/lugares'
  const back = cabana ? `/admin/lugares/${item.lugar.id}` : '/admin/lugares'
  const visible = cabana ? item.activa : item.activo

  if (fotos) return <Fotos item={item} base={base} cabana={cabana} onSaved={setItem} />

  return (
    <div className="stack">
      <Link className="back-link" to={back}>← {cabana ? item.lugar.nombre : 'Lugares'}</Link>
      <p className="eyebrow">{cabana ? 'Cabaña' : 'Lugar'} · {visible ? 'Visible' : 'Sin publicar'}</p>
      <h1>{item.nombre}</h1>
      <Link className="action secondary" to={`${base}/${item.id}/fotos`}>Gestionar fotos ({item.fotos.length})</Link>
      {!cabana && <Cabanas lugarId={item.id} />}
      <h2>Editar datos</h2>
      <Datos item={item} cabana={cabana} base={base} onSaved={setItem} />
      <Visibilidad item={item} cabana={cabana} base={base} onSaved={setItem} />
    </div>
  )
}

export function Nuevo({ cabana = false }) {
  const { lugarId } = useParams()
  return (
    <div className="stack">
      <Link className="back-link" to={cabana ? `/admin/lugares/${lugarId}` : '/admin/lugares'}>← Volver</Link>
      <h1>{cabana ? 'Nueva cabaña' : 'Nuevo lugar'}</h1>
      <Datos cabana={cabana} lugarId={lugarId} base={cabana ? '/admin/cabanas' : '/admin/lugares'} />
    </div>
  )
}

export default function Catalogo({ cabana = false, fotos = false }) {
  const { id } = useParams()
  const lista = useAdminData(cabana ? '/admin/cabanas' : '/admin/lugares')
  if (!lista.data) return <LoadState {...lista} />
  const item = lista.data.items.find((item) => item.id === id)
  if (!item) return <p role="alert">No se encontró {cabana ? 'la cabaña' : 'el lugar'}.</p>
  return <Editor key={item.id} inicial={item} cabana={cabana} fotos={fotos} />
}
