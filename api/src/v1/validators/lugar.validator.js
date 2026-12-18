const Joi = require("joi");

const nombre = Joi.string().trim().min(1).max(100).messages({
  "string.empty": "El nombre no puede estar vacío",
  "string.max": "El nombre puede tener hasta 100 caracteres",
});
// 160 es lo que Google muestra como descripción de la página
const descripcionCorta = Joi.string().trim().allow("").max(160).messages({
  "string.max": "La descripción corta puede tener hasta 160 caracteres",
});
const descripcion = Joi.string().trim().allow("").max(5000).messages({
  "string.max": "La descripción puede tener hasta 5000 caracteres",
});
const ubicacion = Joi.string().trim().allow("").max(500).messages({
  "string.max": "La ubicación puede tener hasta 500 caracteres",
});
const orden = Joi.number().integer().min(0).messages({
  "number.base": "El orden tiene que ser un número",
  "number.integer": "El orden tiene que ser un número entero",
  "number.min": "El orden no puede ser negativo",
});

const crearLugarSchema = Joi.object({
  nombre: nombre.required().messages({ "any.required": "El nombre es obligatorio" }),
  descripcionCorta,
  descripcion,
  ubicacion,
  orden,
});

const editarLugarSchema = Joi.object({
  nombre,
  descripcionCorta,
  descripcion,
  ubicacion,
  orden,
  activo: Joi.boolean().messages({ "boolean.base": "Activo tiene que ser verdadero o falso" }),
})
  .min(1)
  .messages({ "object.min": "No mandaste nada para cambiar" });

module.exports = { crearLugarSchema, editarLugarSchema };
