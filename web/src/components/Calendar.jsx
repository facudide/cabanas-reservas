import { useState } from 'react'
import { fechaISO, inicioMes } from '../utils/fechas'

const nombreMes = new Intl.DateTimeFormat('es-UY', {
  month: 'long', year: 'numeric', timeZone: 'UTC',
})
const nombreDia = new Intl.DateTimeFormat('es-UY', { dateStyle: 'long', timeZone: 'UTC' })

export default function Calendar({ desde, hasta, ocupado, entrada, salida, limiteSalida, onSelect }) {
  const [mes, setMes] = useState(() => inicioMes(desde))
  const primero = new Date(mes)
  const siguiente = inicioMes(mes, 1)
  const cantidad = new Date(Date.UTC(primero.getUTCFullYear(), primero.getUTCMonth() + 1, 0)).getUTCDate()
  const inicioSemana = (primero.getUTCDay() + 6) % 7
  const eligiendoSalida = entrada && !salida

  return (
    <div className="calendar">
      <div className="calendar-nav">
        <button className="round" aria-label="Mes anterior" disabled={mes <= desde}
          onClick={() => setMes(inicioMes(mes, -1))}>←</button>
        <strong aria-live="polite">{nombreMes.format(primero)}</strong>
        <button className="round" aria-label="Mes siguiente" disabled={siguiente > hasta}
          onClick={() => setMes(siguiente)}>→</button>
      </div>
      <div className="calendar-days">
        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((dia) => (
          <span key={dia} aria-hidden="true">{dia}</span>
        ))}
        {Array.from({ length: cantidad }, (_, i) => {
          const fecha = fechaISO(primero.getUTCFullYear(), primero.getUTCMonth(), i + 1)
          const ocupada = ocupado.some((rango) => rango.desde <= fecha && fecha < rango.hasta)
          const soloSalida = eligiendoSalida && fecha === limiteSalida
          const fueraDeRango = fecha < desde || fecha >= hasta || (eligiendoSalida && fecha > limiteSalida)
          const extremo = fecha === entrada || fecha === salida
          const intermedio = entrada < fecha && fecha < salida
          let estado = ''
          if (fecha === entrada) estado = ', entrada'
          else if (fecha === salida) estado = ', salida'
          else if (soloSalida) estado = ', solo salida'

          return (
            <button
              key={fecha}
              style={i === 0 ? { gridColumnStart: inicioSemana + 1 } : undefined}
              aria-label={ocupada && !soloSalida && !extremo
                ? `Ocupado: ${nombreDia.format(new Date(fecha))}`
                : nombreDia.format(new Date(fecha)) + estado}
              aria-pressed={extremo || intermedio}
              aria-current={fecha === desde ? 'date' : undefined}
              className={extremo ? 'endpoint' : soloSalida ? 'checkout' : ocupada ? 'occupied' : ''}
              disabled={!soloSalida && (ocupada || fueraDeRango)}
              onClick={() => onSelect(fecha)}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
      <div className="calendar-key">
        <span>Libre</span>
        <span className="occupied">Ocupado</span>
        {eligiendoSalida && <span className="checkout">Solo salida</span>}
      </div>
    </div>
  )
}
