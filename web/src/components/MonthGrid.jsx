import { fechaISO, inicioMes } from '../utils/fechas'

const nombreMes = new Intl.DateTimeFormat('es-UY', {
  month: 'long', year: 'numeric', timeZone: 'UTC',
})
const nombreDia = new Intl.DateTimeFormat('es-UY', { dateStyle: 'long', timeZone: 'UTC' })

export default function MonthGrid({ mes, onChange, desde, hasta, hoy, renderDay }) {
  const primero = new Date(mes)
  const siguiente = inicioMes(mes, 1)
  const cantidad = new Date(Date.UTC(primero.getUTCFullYear(), primero.getUTCMonth() + 1, 0)).getUTCDate()
  const inicioSemana = (primero.getUTCDay() + 6) % 7

  return (
    <>
      <div className="calendar-nav">
        <button type="button" className="round" aria-label="Mes anterior" disabled={mes <= desde}
          onClick={() => onChange(inicioMes(mes, -1))}>←</button>
        <strong aria-live="polite">{nombreMes.format(primero)}</strong>
        <button type="button" className="round" aria-label="Mes siguiente" disabled={siguiente > hasta}
          onClick={() => onChange(siguiente)}>→</button>
      </div>
      <div className="calendar-days">
        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((dia) => (
          <span key={dia} aria-hidden="true">{dia}</span>
        ))}
        {Array.from({ length: cantidad }, (_, i) => {
          const fecha = fechaISO(primero.getUTCFullYear(), primero.getUTCMonth(), i + 1)
          return (
            <button
              type="button"
              key={fecha}
              style={i === 0 ? { gridColumnStart: inicioSemana + 1 } : undefined}
              aria-current={fecha === hoy ? 'date' : undefined}
              {...renderDay(fecha, nombreDia.format(new Date(fecha)))}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
    </>
  )
}
