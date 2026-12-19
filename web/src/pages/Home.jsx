import { Link } from 'react-router-dom'
import { useCallback, useState } from 'react'
import Availability from '../components/Availability'
import Card from '../components/Card'
import Photo from '../components/Photo'
import PublicLoadState from '../components/PublicLoadState'
import { api } from '../config/api.config'
import { getErrorMessage } from '../config/errors'
import usePublicGet, { usePublicData } from '../hooks/usePublicData'

function Disponibilidad({ lugares }) {
  const [id, setId] = useState('')
  const cargarGrupos = useCallback((signal) => Promise.allSettled(
    lugares.map(({ slug }) => api.get(`/lugares/${encodeURIComponent(slug)}`, { signal })),
  ), [lugares])
  const consulta = usePublicData(cargarGrupos)
  const grupos = []
  const errores = []
  consulta.data?.forEach((result, index) => {
    if (result.status === 'fulfilled') grupos.push(result.value.data)
    else errores.push(`${lugares[index].nombre}: ${getErrorMessage(result.reason)}`)
  })
  const cabanas = grupos.flatMap((grupo) => grupo.cabanas)
  const cabana = cabanas.find((item) => item.id === id) ?? cabanas[0]

  return (
    <>
      <div className="availability-heading">
        <div>
          <p className="eyebrow">Elegí tus fechas</p>
          <h2>Disponibilidad</h2>
        </div>
        {cabana && (
          <select aria-label="Elegí una cabaña" value={cabana.id} onChange={(event) => setId(event.target.value)}>
            {grupos.filter((grupo) => grupo.cabanas.length).map(({ lugar, cabanas }) => (
              <optgroup key={lugar.id} label={lugar.nombre}>
                {cabanas.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
              </optgroup>
            ))}
          </select>
        )}
      </div>
      {!consulta.data && <PublicLoadState {...consulta}>Cargando cabañas…</PublicLoadState>}
      {errores.length > 0 && <PublicLoadState error={errores.join(' ')} retry={consulta.retry} />}
      {cabana && <Availability key={cabana.id} cabana={cabana} />}
      {consulta.data && !cabana && !errores.length && <p>Todavía no hay cabañas publicadas.</p>}
    </>
  )
}

export default function Home() {
  const consulta = usePublicGet('/lugares')
  const items = consulta.data?.items ?? []
  const principal = items.find((lugar) => lugar.fotos.length)
  const portada = principal && [...principal.fotos].sort((a, b) => a.orden - b.orden)[0]

  return (
    <>
      <header className="hero block">
        {portada && <Photo portada foto={portada} description={principal.nombre} />}
        <div>
          <p className="eyebrow">San Gregorio de Polanco · Uruguay</p>
          <h1>Entre el río y el campo</h1>
          <p>Cabañas para descansar a orillas del río Negro o entre los árboles de la chacra.</p>
          <div className="hero-actions">
            <Link className="button light" to="#lugares">Ver los lugares <span aria-hidden="true">↓</span></Link>
            <Link className="button outline" to="#disponibilidad">Ver disponibilidad</Link>
          </div>
        </div>
      </header>
      <section className="wrap section" id="lugares" tabIndex={-1} aria-labelledby="places-title">
        <p className="eyebrow">Los lugares</p>
        <h2 id="places-title">Elegí tu lugar</h2>
        {!consulta.data && <PublicLoadState {...consulta}>Cargando lugares…</PublicLoadState>}
        {consulta.data && !items.length && <p>Todavía no hay lugares publicados.</p>}
        {items.length > 0 && (
          <div className="cards">
            {items.map((lugar, index) => (
              <Card key={lugar.id} item={lugar} to={`/lugares/${lugar.slug}`} label={`Lugar 0${index + 1}`} />
            ))}
          </div>
        )}
      </section>
      <section className="wrap section" id="disponibilidad" tabIndex={-1}>
        {items.length > 0 ? <Disponibilidad lugares={items} /> : (
          <>
            <h2>Disponibilidad</h2>
            {!consulta.data && !consulta.error ? <p>Cargando cabañas…</p> : (
              <p>{consulta.error ? 'No pudimos cargar la disponibilidad.' : 'Todavía no hay cabañas publicadas.'}</p>
            )}
          </>
        )}
      </section>
      <section className="block section steps" id="como-reservar" tabIndex={-1}>
        <h2>Cómo reservar</h2>
        <ol>
          <li><h3>Elegí una cabaña</h3><p>Conocé los dos lugares, mirá las fotos y fijate cuántas personas pueden quedarse.</p></li>
          <li><h3>Buscá tus fechas</h3><p>Marcá la entrada y la salida en el calendario de la cabaña que te gustó.</p></li>
          <li><h3>Escribinos por WhatsApp</h3><p>Mandanos el mensaje con tus fechas. Te respondemos para confirmar la reserva.</p></li>
        </ol>
      </section>
    </>
  )
}
