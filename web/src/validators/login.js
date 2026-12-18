import Joi from 'joi'

export const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).required().messages({
    'string.empty': 'Ingresá tu email.',
    'string.email': 'Revisá el formato del email.',
  }),
  password: Joi.string().max(200).required().messages({
    'string.empty': 'Ingresá tu contraseña.',
    'string.max': 'La contraseña es demasiado larga.',
  }),
})
