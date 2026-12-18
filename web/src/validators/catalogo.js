import Joi from 'joi'

const textos = {
  nombre: Joi.string().trim().max(100).required().messages({
    'string.empty': 'Ingresá un nombre.',
    'string.max': 'El nombre admite hasta 100 caracteres.',
  }),
  descripcionCorta: Joi.string().trim().allow('').max(160).messages({
    'string.max': 'La descripción corta admite hasta 160 caracteres.',
  }),
  descripcion: Joi.string().trim().allow('').max(5000).messages({
    'string.max': 'La descripción admite hasta 5000 caracteres.',
  }),
}

export const lugarSchema = Joi.object({
  ...textos,
  ubicacion: Joi.string().trim().allow('').max(500).messages({
    'string.max': 'La ubicación admite hasta 500 caracteres.',
  }),
  orden: Joi.number().empty('').integer().min(0).messages({
    '*': 'Ingresá un orden entero de 0 en adelante.',
  }),
})

const ambientes = Joi.number().empty('').integer().min(0).max(20).messages({
  '*': 'Ingresá un número entero entre 0 y 20.',
})

export const cabanaSchema = Joi.object({
  ...textos,
  capacidad: Joi.number().integer().min(1).max(50).required().messages({
    '*': 'Ingresá una capacidad de 1 a 50 personas.',
  }),
  dormitorios: ambientes,
  banos: ambientes,
  servicios: Joi.string().trim().empty('').default([]).custom((value, helpers) => {
    const servicios = value.split(',').map((item) => item.trim())
    if (servicios.length > 30) return helpers.error('servicios.limite')
    if (servicios.some((item) => !item || item.length > 40)) return helpers.error('servicios.texto')
    if (new Set(servicios).size !== servicios.length) return helpers.error('servicios.repetido')
    return servicios
  }).messages({
    'servicios.limite': 'Podés ingresar hasta 30 servicios.',
    'servicios.texto': 'Cada servicio tiene que tener entre 1 y 40 caracteres.',
    'servicios.repetido': 'Hay un servicio repetido.',
  }),
})

export const fotoSchema = Joi.object({
  alt: Joi.string().trim().max(200).required().messages({
    'string.empty': 'Describí la foto.',
    'string.max': 'El texto admite hasta 200 caracteres.',
  }),
})
