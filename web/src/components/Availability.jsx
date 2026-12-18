import { useEffect, useState } from 'react'
import { getErrorMessage } from '../config/errors'
import { getDisponibilidad } from '../mocks/disponibilidad'
import { fechaCorta, fechaISO, hoyEnUruguay } from '../utils/fechas'
import Calendar from './Calendar'
import ErrorAlert from './ErrorAlert'
import './Availability.css'

export default function Availability({ cabana }) {
  const [disponibilidad, setDisponibilidad] = useState(null)
  const [serverError, setServerError] = useState('')
  const [entrada, setEntrada] = useState('')
  const [salida, setSalida] = useState('')

  useEffect(() => {
    const desde = hoyEnUruguay()
    const hoy = new Date(desde)
    // Un 29 de febrero, la ventana de 12 meses termina el 28 del año siguiente.
    const dia = desde.endsWith('-02-29') ? 28 : hoy.getUTCDate()
    const hasta = fechaISO(hoy.getUTCFullYear() + 1, hoy.getUTCMonth(), dia)

    getDisponibilidad(cabana.id, { desde, hasta })
      .then(({ ocupado }) => setDisponibilidad({ desde, hasta, ocupado }))
      .catch((error) => setServerError(getErrorMessage(error)))
  }, [cabana.id])

  if (serverError) return <ErrorAlert message={serverError} />
  if (!disponibilidad) return <p role="status">Cargando disponibilidad…</p>

  // La primera noche ocupada todavía sirve como día de salida.
  const limiteSalida = disponibilidad.ocupado.reduce((limite, rango) => (
    rango.desde > entrada && rango.desde < limite ? rango.desde : limite
  ), disponibilidad.hasta)

  function seleccionar(fecha) {
    if (entrada && !salida && fecha > entrada) {
      if (fecha <= limiteSalida) setSalida(fecha)
    } else {
      setEntrada(fecha === entrada && !salida ? '' : fecha)
      setSalida('')
    }
  }

  const numero = import.meta.env.VITE_WHATSAPP_NUMBER?.trim()
  const numeroValido = /^[1-9]\d{6,14}$/.test(numero)
  const llegada = fechaCorta(entrada)
  const partida = fechaCorta(salida)
  const mensaje = `¡Hola! Quería consultar por ${cabana.nombre} (${cabana.lugar.nombre}) del ${llegada} al ${partida}. ¿Está disponible?`

  return (
    <section className="availability" aria-labelledby="availability-title">
      <h2 id="availability-title">Disponibilidad</h2>
      <div className="availability-content">
        <Calendar
          {...disponibilidad}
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
          {salida && numeroValido ? (
            <a className="whatsapp" href={`https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`}
              target="_blank" rel="noopener noreferrer">
              Consultar por WhatsApp
            </a>
          ) : (
            <button className="whatsapp" disabled>Consultar por WhatsApp</button>
          )}
          {salida && !numeroValido && <p role="status">La consulta por WhatsApp todavía no está disponible.</p>}
          {entrada && <button className="clear-dates" onClick={() => seleccionar('')}>Borrar fechas</button>}
        </div>
      </div>
    </section>
  )
}
