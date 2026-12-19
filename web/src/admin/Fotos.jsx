import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { joiResolver } from '@hookform/resolvers/joi'
import ErrorAlert from '../components/ErrorAlert'
import FormField from '../components/FormField'
import { api } from '../config/api.config'
import { getErrorMessage } from '../config/errors'
import { fotoSchema } from '../validators/catalogo'
import Confirm from './Confirm'

function TextoFoto({ foto, loading, guardar }) {
  const { register, handleSubmit, formState: { errors, isValid, isDirty } } = useForm({
    resolver: joiResolver(fotoSchema), mode: 'onChange', defaultValues: { alt: foto.alt },
  })
  return (
    <form noValidate onSubmit={handleSubmit(guardar)}>
      <FormField label="Texto alternativo" registration={register('alt')} maxLength={200} error={errors.alt?.message} />
      <button disabled={!isDirty || !isValid || loading}>Guardar texto</button>
    </form>
  )
}

export default function Fotos({ item, base, cabana, onSaved }) {
  const [borrar, setBorrar] = useState(null)
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')
  const [message, setMessage] = useState('')
  const path = `${base}/${item.id}/fotos`

  function cambiar(request) {
    setLoading(true)
    setServerError('')
    setMessage('')
    return request.then(({ data }) => {
      onSaved(cabana ? data.cabana : data.lugar)
      setMessage(data.message)
    }).catch((error) => setServerError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  function subir(event) {
    const archivos = Array.from(event.target.files)
    event.target.value = ''
    if (!archivos.length) return
    setMessage('')
    if (archivos.length > 10) return setServerError('Elegí hasta 10 fotos por vez.')
    if (archivos.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
      return setServerError('Las fotos tienen que ser JPG, PNG o WebP.')
    }
    if (archivos.some((file) => file.size > 8 * 1024 * 1024)) {
      return setServerError('Cada foto puede pesar hasta 8 MB.')
    }
    const form = new FormData()
    archivos.forEach((file) => form.append('fotos', file))
    cambiar(api.post(path, form))
  }

  function mover(index, direccion) {
    const orden = item.fotos.map((foto) => foto.id)
    const [id] = orden.splice(index, 1)
    orden.splice(index + direccion, 0, id)
    cambiar(api.patch(`${path}/orden`, { orden }))
  }

  return (
    <div className="stack">
      <Link className="back-link" to={`${base}/${item.id}`}>← {item.nombre}</Link>
      <h1>Fotos</h1>
      <label>Subir fotos
        <input type="file" name="fotos" multiple disabled={loading} accept="image/jpeg,image/png,image/webp" onChange={subir} />
      </label>
      <p>Hasta 10 fotos JPG, PNG o WebP por vez, de hasta 8 MB cada una. La primera es la portada.</p>
      <ErrorAlert message={serverError} />
      {(loading || message) && <p role="status">{loading ? 'Guardando…' : message}</p>}
      {item.fotos.map((foto, index) => (
        <section className="admin-panel stack" key={foto.id} aria-label={`Foto ${index + 1}`}>
          <h2>{index === 0 ? 'Portada' : `Foto ${index + 1}`}</h2>
          <img className="admin-photo" alt={foto.alt} loading="lazy" width="800" height="600"
            src={foto.url.replace('/upload/', '/upload/f_auto,q_auto,w_800/')} />
          <TextoFoto key={foto.alt} foto={foto} loading={loading}
            guardar={(datos) => cambiar(api.patch(`${path}/${foto.id}`, datos))} />
          {item.fotos.length > 1 && (
            <>
              <button className="secondary" disabled={loading || !index} onClick={() => mover(index, -1)}>Mover antes</button>
              <button className="secondary" disabled={loading || index === item.fotos.length - 1}
                onClick={() => mover(index, 1)}>Mover después</button>
            </>
          )}
          <button className="dark" disabled={loading} onClick={() => setBorrar(foto)}>Eliminar foto</button>
        </section>
      ))}
      {borrar && (
        <Confirm title="¿Eliminar foto?" action="Sí, eliminar foto" onClose={() => setBorrar(null)}
          onConfirm={() => {
            setBorrar(null)
            cambiar(api.delete(`${path}/${borrar.id}`))
          }}>
          <img className="confirm-photo" alt={borrar.alt} src={borrar.url.replace('/upload/', '/upload/f_auto,q_auto,w_400/')} />
          Esta acción no se puede deshacer.
        </Confirm>
      )}
    </div>
  )
}
