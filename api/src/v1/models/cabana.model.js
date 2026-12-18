const mongoose = require("mongoose");

// Se muestra igual que el contrato: id en vez de _id, y sin campos internos
const transform = (doc, ret) => {
  ret.id = ret._id.toString();
  delete ret._id;
  delete ret.__v;
  delete ret.publicId;
  delete ret.reservasVersion;
  // Si el lugar viene populado, el contrato solo pide estos tres datos
  if (ret.lugar && ret.lugar.slug) {
    ret.lugar = { id: ret.lugar.id, slug: ret.lugar.slug, nombre: ret.lugar.nombre };
  }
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

// Las cabañas no tienen precio: se consulta por WhatsApp
const cabanaSchema = new mongoose.Schema(
  {
    lugar: { type: mongoose.Schema.Types.ObjectId, ref: "Lugar", required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    nombre: { type: String, required: true, trim: true },
    descripcionCorta: { type: String, default: "" },
    descripcion: { type: String, default: "" },
    capacidad: { type: Number, required: true, min: 1 },
    dormitorios: { type: Number, default: 1, min: 0 },
    banos: { type: Number, default: 1, min: 0 },
    servicios: { type: [String], default: [] },
    fotos: { type: [fotoSchema], default: [] },
    activa: { type: Boolean, default: true },
    // Se incrementa en cada reserva nueva: así dos cargas simultáneas chocan en la transacción
    reservasVersion: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { transform } }
);

cabanaSchema.index({ lugar: 1, activa: 1 });

module.exports = mongoose.model("Cabana", cabanaSchema);
