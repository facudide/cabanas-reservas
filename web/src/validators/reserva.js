import Joi from 'joi'
import { fechaISO } from '../utils/fechas'

const fecha = Joi.string().required().custom((value, helpers) => {
  const [year, month, day] = value.split('-').map(Number)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || fechaISO(year, month - 1, day) !== value) {
    return helpers.error('fecha.invalida')
  }
  return value
}).messages({
  'fecha.invalida': 'Elegí una fecha válida.',
  'string.empty': 'Elegí una fecha.',
  'any.required': 'Elegí una fecha.',
})

export const reservaSchema = Joi.object({
  cabanaId: Joi.string().required().messages({ 'string.empty': 'Elegí una cabaña.' }),
  desde: fecha,
  hasta: fecha.custom((value, helpers) => {
    if (value <= helpers.state.ancestors[0].desde) return helpers.error('fecha.rango')
    return value
  }).messages({ 'fecha.rango': 'La salida tiene que ser posterior a la entrada.' }),
  nombre: Joi.string().trim().max(100).when('$reserva.cliente', {
    is: Joi.exist(), then: Joi.string().min(1).required(), otherwise: Joi.string().allow(''),
  }).messages({
    'string.empty': 'Ingresá el nombre del cliente.',
    'string.max': 'El nombre admite hasta 100 caracteres.',
  }),
  telefono: Joi.string().trim().allow('').max(30).custom((value, helpers) => {
    if (!helpers.state.ancestors[0].nombre) return helpers.error('cliente.nombre')
    return value
  }).messages({
    'string.max': 'El teléfono admite hasta 30 caracteres.',
    'cliente.nombre': 'Para guardar el teléfono, ingresá también el nombre.',
  }),
  huespedes: Joi.number().empty('').integer().min(1).max(50).when('$reserva.huespedes', {
    is: Joi.exist(), then: Joi.required(),
  }).messages({
    '*': 'Ingresá entre 1 y 50 huéspedes.',
  }),
  notas: Joi.string().trim().allow('').max(500).messages({
    'string.max': 'Las notas admiten hasta 500 caracteres.',
  }),
})
