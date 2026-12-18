import { Link } from 'react-router-dom'
import { useState } from 'react'
import Availability from '../components/Availability'
import Card from '../components/Card'
import { getLugar, getLugares } from '../mocks/catalogo'
import portada from '../mocks/fotos/portada.webp'

function Disponibilidad({ lugares }) {
  const [id, setId] = useState('')
  const grupos = lugares.map(({ slug }) => getLugar(slug))
  const cabanas = grupos.flatMap((grupo) => grupo.cabanas)
  const cabana = cabanas.find((item) => item.id === id) ?? cabanas[0]

  return (
    <section className="wrap section" id="disponibilidad" tabIndex={-1}>
      <div className="availability-heading">
        <div>
          <p className="eyebrow">Elegí tus fechas</p>
          <h2>Disponibilidad</h2>
        </div>
        {cabana && (
          <select aria-label="Elegí una cabaña" value={cabana.id} onChange={(event) => setId(event.target.value)}>
            {grupos.map(({ lugar, cabanas }) => (
              <optgroup key={lugar.id} label={lugar.nombre}>
                {cabanas.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
              </optgroup>
            ))}
          </select>
        )}
      </div>
      {cabana ? <Availability key={cabana.id} cabana={cabana} /> : <p>Todavía no hay cabañas publicadas.</p>}
    </section>
  )
}

export default function Home() {
  const { items } = getLugares()

  return (
    <>
      <header className="hero block">
        <img src={portada} width="1600" height="900" fetchPriority="high"
          alt="Cabaña de madera entre los sauces a orillas del río al atardecer" />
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
        <div className="cards">
          {items.map((lugar, index) => (
            <Card key={lugar.id} item={lugar} to={`/lugares/${lugar.slug}`} label={`Lugar 0${index + 1}`} />
          ))}
        </div>
      </section>
      <Disponibilidad lugares={items} />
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
