export function hoyEnUruguay() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Montevideo' }).format(new Date())
}

// El contrato usa días sin hora. Toda la aritmética se hace en UTC.
export function fechaISO(anio, mes, dia) {
  return new Date(Date.UTC(anio, mes, dia)).toISOString().slice(0, 10)
}

export function inicioMes(fecha, desplazamiento = 0) {
  const dia = new Date(fecha)
  return fechaISO(dia.getUTCFullYear(), dia.getUTCMonth() + desplazamiento, 1)
}

export function fechaCorta(fecha) {
  return fecha.split('-').reverse().join('/')
}
