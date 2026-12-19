import { useState } from 'react'
import Calendar from '../components/Calendar'
import { fechaCorta, hoyEnUruguay, inicioMes } from '../utils/fechas'
import LoadState from './LoadState'
import useAdminData from './useAdminData'

export default function Rango({ cabanaId, reservaId, mesInicial, entrada, salida, onChange }) {
  const [mes, setMes] = useState(() => inicioMes(entrada || mesInicial))
  const eligiendoSalida = entrada && !salida
  // Al cruzar de mes necesitamos el primer obstáculo desde la entrada, incluso si ya no se ve.
  const desde = eligiendoSalida && entrada < mes ? entrada : mes
  const query = new URLSearchParams({ cabanaId, desde, hasta: inicioMes(mes, 1), limit: 50 })
  const agenda = useAdminData(`/admin/reservas?${query}`)
  if (!agenda.data) return <LoadState {...agenda} />

  const ocupado = agenda.data.items.filter((item) => item.id !== reservaId)
  const siguiente = ocupado.find((item) => item.hasta > entrada)
  const limiteSalida = siguiente?.desde
  const conflicto = entrada && limiteSalida && (limiteSalida <= entrada || limiteSalida < salida)

  function seleccionar(fecha) {
    if (eligiendoSalida && !conflicto && fecha > entrada) onChange(entrada, fecha)
    else onChange(fecha, '')
  }

  return (
    <section className="stack" aria-label="Fechas">
      <div aria-live="polite" className="range-summary">
        <p>Entrada<br /><strong>{fechaCorta(entrada) || 'Sin elegir'}</strong></p>
        <p>Salida<br /><strong>{fechaCorta(salida) || 'Sin elegir'}</strong></p>
      </div>
      <div className="admin-panel month">
        <Calendar mes={mes} onChange={setMes} hoy={hoyEnUruguay()} ocupado={ocupado}
          entrada={conflicto ? '' : entrada} salida={conflicto ? '' : salida}
          limiteSalida={limiteSalida} onSelect={seleccionar} />
      </div>
      <p>{conflicto ? 'Elegí una nueva entrada.' : !entrada ? 'Elegí la entrada y después la salida.'
        : !salida ? 'Elegí la salida. Puede coincidir con otra entrada.' : 'La noche de salida queda libre.'}</p>
      {entrada && <button type="button" className="secondary" onClick={() => onChange('', '')}>Borrar fechas</button>}
    </section>
  )
}
