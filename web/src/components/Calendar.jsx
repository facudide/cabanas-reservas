import MonthGrid from './MonthGrid'

export default function Calendar({ mes, onChange, desde, hasta, hoy = desde, ocupado, entrada, salida, limiteSalida, onSelect }) {
  const eligiendoSalida = entrada && !salida

  function renderDay(fecha, label) {
    const ocupada = ocupado.some((rango) => rango.desde <= fecha && fecha < rango.hasta)
    const soloSalida = eligiendoSalida && fecha === limiteSalida
    const fueraDeRango = fecha < desde || fecha >= hasta || (eligiendoSalida && fecha > limiteSalida)
    const extremo = fecha === entrada || fecha === salida
    const intermedio = entrada < fecha && fecha < salida
    let estado = ''
    if (fecha === entrada) estado = ', entrada'
    else if (fecha === salida) estado = ', salida'
    else if (soloSalida) estado = ', solo salida'

    return {
      'aria-label': ocupada && !soloSalida && !extremo ? `Ocupado: ${label}` : label + estado,
      'aria-pressed': extremo || intermedio,
      className: extremo ? 'endpoint' : soloSalida ? 'checkout' : ocupada ? 'occupied' : '',
      disabled: !soloSalida && (ocupada || fueraDeRango),
      onClick: () => onSelect(fecha),
    }
  }

  return (
    <div className="calendar">
      <MonthGrid mes={mes} onChange={onChange} desde={desde} hasta={hasta} hoy={hoy} renderDay={renderDay} />
      <div className="calendar-key">
        <span>Libre</span>
        <span className="occupied">Ocupado</span>
        {eligiendoSalida && <span className="checkout">Solo salida</span>}
      </div>
    </div>
  )
}
