const Joi = require("joi");

const ordenFotosSchema = Joi.object({
  orden: Joi.array().items(Joi.string().trim().min(1)).min(1).required().messages({
    "array.base": "El orden tiene que ser una lista de ids de fotos",
    "array.min": "El orden tiene que incluir al menos una foto",
    "any.required": "Falta el orden de las fotos",
  }),
});

const editarFotoSchema = Joi.object({
  alt: Joi.string().trim().min(1).max(200).required().messages({
    "string.empty": "El texto alternativo no puede estar vacío",
    "string.max": "El texto alternativo puede tener hasta 200 caracteres",
    "any.required": "Falta el texto alternativo",
  }),
});

module.exports = { ordenFotosSchema, editarFotoSchema };
