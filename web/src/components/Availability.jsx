import { useState } from 'react'
import usePublicGet from '../hooks/usePublicData'
import { fechaCorta, fechaISO, hoyEnUruguay, inicioMes } from '../utils/fechas'
import WhatsAppButton from './WhatsAppButton'
import Calendar from './Calendar'
import PublicLoadState from './PublicLoadState'
import './Availability.css'

export default function Availability({ cabana }) {
  const [ventana] = useState(() => {
    const desde = hoyEnUruguay()
    const hoy = new Date(desde)
    // Un 29 de febrero, la ventana de 12 meses termina el 28 del año siguiente.
    const dia = desde.endsWith('-02-29') ? 28 : hoy.getUTCDate()
    const hasta = fechaISO(hoy.getUTCFullYear() + 1, hoy.getUTCMonth(), dia)
    return { desde, hasta }
  })
  const [mes, setMes] = useState(() => inicioMes(ventana.desde))
  const [entrada, setEntrada] = useState('')
  const [salida, setSalida] = useState('')
  const consulta = usePublicGet(`/cabanas/${encodeURIComponent(cabana.id)}/disponibilidad`, ventana)

  if (!consulta.data) return <PublicLoadState {...consulta}>Cargando disponibilidad…</PublicLoadState>
  const { ocupado } = consulta.data
  if (!Array.isArray(ocupado)) {
    return <PublicLoadState error="No pudimos consultar las fechas." retry={consulta.retry} />
  }

  // La primera noche ocupada todavía sirve como día de salida.
  const limiteSalida = ocupado.reduce((limite, rango) => (
    rango.desde > entrada && rango.desde < limite ? rango.desde : limite
  ), ventana.hasta)

  function seleccionar(fecha) {
    if (entrada && !salida && fecha > entrada) {
      if (fecha <= limiteSalida) setSalida(fecha)
    } else {
      setEntrada(fecha === entrada && !salida ? '' : fecha)
      setSalida('')
    }
  }

  const llegada = fechaCorta(entrada)
  const partida = fechaCorta(salida)
  const mensaje = `¡Hola! Quería consultar por ${cabana.nombre} (${cabana.lugar.nombre}) del ${llegada} al ${partida}. ¿Está disponible?`

  return (
    <section className="availability" aria-labelledby="availability-title">
      <h3 id="availability-title">{cabana.nombre}</h3>
      <div className="availability-content">
        <Calendar
          {...ventana}
          ocupado={ocupado}
          mes={mes}
          onChange={setMes}
          entrada={entrada}
          salida={salida}
          limiteSalida={limiteSalida}
          onSelect={seleccionar}
        />
        <div className="stay">
          <h3>Tu estadía</h3>
          <div aria-live="polite">
            <dl>
              <div><dt>Entrada</dt><dd>{llegada || 'Sin elegir'}</dd></div>
              <div><dt>Salida</dt><dd>{partida || 'Sin elegir'}</dd></div>
            </dl>
            {!entrada && <p>Elegí la entrada y después la salida en el calendario.</p>}
            {entrada && !salida && <p>Elegí la salida. Podés salir hasta el {fechaCorta(limiteSalida)} inclusive.</p>}
            {salida && <p>La noche de salida no se cuenta.</p>}
          </div>
          <WhatsAppButton message={mensaje} disabled={!salida} />
          {entrada && <button className="clear-dates" onClick={() => seleccionar('')}>Borrar fechas</button>}
        </div>
      </div>
    </section>
  )
}
