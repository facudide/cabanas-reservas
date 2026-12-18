const Joi = require("joi");

const nombre = Joi.string().trim().min(1).max(100).messages({
  "string.empty": "El nombre no puede estar vacío",
  "string.max": "El nombre puede tener hasta 100 caracteres",
});
const descripcionCorta = Joi.string().trim().allow("").max(160).messages({
  "string.max": "La descripción corta puede tener hasta 160 caracteres",
});
const descripcion = Joi.string().trim().allow("").max(5000).messages({
  "string.max": "La descripción puede tener hasta 5000 caracteres",
});
const capacidad = Joi.number().integer().min(1).max(50).messages({
  "number.base": "La capacidad tiene que ser un número",
  "number.integer": "La capacidad tiene que ser un número entero",
  "number.min": "La capacidad tiene que ser de al menos 1 persona",
  "number.max": "La capacidad máxima es de 50 personas",
});
const ambientes = (cosa) =>
  Joi.number().integer().min(0).max(20).messages({
    "number.base": `Los ${cosa} tienen que ser un número`,
    "number.integer": `Los ${cosa} tienen que ser un número entero`,
    "number.min": `Los ${cosa} no pueden ser negativos`,
    "number.max": `Son demasiados ${cosa}`,
  });
const servicios = Joi.array()
  .items(
    Joi.string().trim().min(1).max(40).messages({
      "string.empty": "Un servicio no puede estar vacío",
      "string.max": "Cada servicio puede tener hasta 40 caracteres",
    })
  )
  .max(30)
  .unique()
  .messages({
    "array.base": "Los servicios tienen que ser una lista",
    "array.max": "Podés cargar hasta 30 servicios",
    "array.unique": "Hay un servicio repetido",
  });

const crearCabanaAdminSchema = Joi.object({
  lugarId: Joi.string().required().messages({
    "string.empty": "Elegí el lugar de la cabaña",
    "any.required": "Elegí el lugar de la cabaña",
  }),
  nombre: nombre.required().messages({ "any.required": "El nombre es obligatorio" }),
  descripcionCorta,
  descripcion,
  capacidad: capacidad.required().messages({ "any.required": "La capacidad es obligatoria" }),
  dormitorios: ambientes("dormitorios"),
  banos: ambientes("baños"),
  servicios,
});

// El lugar no se cambia: una cabaña no se mueve de un lugar a otro
const editarCabanaAdminSchema = Joi.object({
  nombre,
  descripcionCorta,
  descripcion,
  capacidad,
  dormitorios: ambientes("dormitorios"),
  banos: ambientes("baños"),
  servicios,
  activa: Joi.boolean().messages({ "boolean.base": "Activa tiene que ser verdadero o falso" }),
})
  .min(1)
  .messages({ "object.min": "No mandaste nada para cambiar" });

module.exports = { crearCabanaAdminSchema, editarCabanaAdminSchema };
