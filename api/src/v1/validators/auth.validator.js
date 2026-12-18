const Joi = require("joi");

const loginSchema = Joi.object({
  email: Joi.string()
    .trim()
    .lowercase()
    .email({ tlds: { allow: false } })
    .required()
    .messages({
      "string.empty": "El email es obligatorio",
      "string.email": "El email no es válido",
      "any.required": "El email es obligatorio",
    }),
  password: Joi.string().min(1).max(200).required().messages({
    "string.empty": "La contraseña es obligatoria",
    "string.max": "La contraseña es demasiado larga",
    "any.required": "La contraseña es obligatoria",
  }),
});

module.exports = { loginSchema };
