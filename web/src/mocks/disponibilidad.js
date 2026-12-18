import { inicioMes } from '../utils/fechas'

// GET /cabanas/:id/disponibilidad?desde=...&hasta=...
export async function getDisponibilidad(id, { desde, hasta }) {
  const ocupado = []
  const offset = parseInt(id.slice(-1), 16) % 4

  // Variamos las noches de ejemplo por cabaña para que el mock no quede en el pasado.
  for (let mes = inicioMes(desde); mes < hasta; mes = inicioMes(mes, 1)) {
    const fecha = (dia) => mes.slice(0, 8) + String(dia + offset).padStart(2, '0')
    for (const [entrada, salida] of [[5, 8], [18, 22]]) {
      const rango = { desde: fecha(entrada), hasta: fecha(salida) }
      if (rango.desde < hasta && rango.hasta > desde) ocupado.push(rango)
    }
  }

  return { message: 'Disponibilidad de la cabaña', ocupado }
}
