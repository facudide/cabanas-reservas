const mongoose = require("mongoose");

// Se muestra igual que el contrato: id en vez de _id, y sin campos internos
const transform = (doc, ret) => {
  ret.id = ret._id.toString();
  delete ret._id;
  delete ret.__v;
  delete ret.publicId;
  return ret;
};

const fotoSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    // Id de Cloudinary, para poder borrar la foto de allá también
    publicId: { type: String },
    alt: { type: String, default: "" },
    orden: { type: Number, default: 0 },
  },
  { toJSON: { transform } }
);

// Pedacito de Pueblo tiene dos lugares (el Rancho del río y la Chacra), cada uno con sus cabañas
const lugarSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    nombre: { type: String, required: true, trim: true },
    descripcionCorta: { type: String, default: "" },
    descripcion: { type: String, default: "" },
    ubicacion: { type: String, default: "" },
    fotos: { type: [fotoSchema], default: [] },
    orden: { type: Number, default: 0 },
    activo: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { transform } }
);

module.exports = mongoose.model("Lugar", lugarSchema);
