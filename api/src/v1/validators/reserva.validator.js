const Joi = require("joi");

// El día real del calendario (que no exista el 31 de febrero) lo revisa el service
const fecha = Joi.string()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .messages({
    "string.pattern.base": "La fecha tiene que tener el formato AAAA-MM-DD",
    "string.empty": "La fecha no puede estar vacía",
    "string.base": "La fecha tiene que ser un texto AAAA-MM-DD",
  });

const clienteSchema = Joi.object({
  nombre: Joi.string().trim().min(1).max(100).required().messages({
    "string.empty": "El nombre del cliente no puede estar vacío",
    "string.max": "El nombre del cliente es demasiado largo",
    "any.required": "El nombre del cliente es obligatorio",
  }),
  telefono: Joi.string().trim().allow("").max(30).messages({
    "string.max": "El teléfono es demasiado largo",
  }),
}).messages({
  "object.base": "El cliente tiene que tener nombre y teléfono",
});

const huespedes = Joi.number().integer().min(1).max(50).messages({
  "number.base": "Los huéspedes tienen que ser un número",
  "number.integer": "Los huéspedes tienen que ser un número entero",
  "number.min": "Tiene que haber al menos 1 huésped",
  "number.max": "Son demasiados huéspedes",
});

const notas = Joi.string().trim().allow("").max(500).messages({
  "string.max": "Las notas pueden tener hasta 500 caracteres",
});

const crearReservaAdminSchema = Joi.object({
  tipo: Joi.string().valid("reserva", "bloqueo").default("reserva").messages({
    "any.only": "El tipo tiene que ser reserva o bloqueo",
  }),
  cabanaId: Joi.string().required().messages({
    "string.empty": "Elegí una cabaña",
    "any.required": "Elegí una cabaña",
  }),
  desde: fecha.required().messages({ "any.required": "Falta la fecha de entrada" }),
  hasta: fecha.required().messages({ "any.required": "Falta la fecha de salida" }),
  // Un bloqueo es un día tomado por los dueños: no lleva cliente
  cliente: Joi.when("tipo", {
    is: "bloqueo",
    then: Joi.forbidden().messages({ "any.unknown": "Un bloqueo no lleva cliente" }),
    otherwise: clienteSchema,
  }),
  huespedes,
  notas,
});

const editarReservaAdminSchema = Joi.object({
  desde: fecha,
  hasta: fecha,
  cliente: clienteSchema,
  huespedes,
  notas,
})
  .min(1)
  .messages({ "object.min": "No mandaste nada para cambiar" });

module.exports = { crearReservaAdminSchema, editarReservaAdminSchema };
