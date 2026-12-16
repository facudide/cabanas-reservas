const mongoose = require("mongoose");

const reservaSchema = new mongoose.Schema(
  {
    codigo: { type: String, required: true, unique: true },
    cabana: { type: mongoose.Schema.Types.ObjectId, ref: "Cabana", required: true },
    // "bloqueo" es una fecha tomada por los dueños (mantenimiento, uso propio): no tiene cliente
    tipo: { type: String, enum: ["reserva", "bloqueo"], default: "reserva" },
    // Fechas sin hora (medianoche UTC): desde = entrada, hasta = salida
    desde: { type: Date, required: true },
    hasta: { type: Date, required: true },
    noches: { type: Number, required: true, min: 1 },
    huespedes: { type: Number, min: 1 },
    cliente: {
      nombre: { type: String },
      telefono: { type: String },
      email: { type: String },
    },
    origen: { type: String, enum: ["web", "whatsapp", "telefono", "otro"], default: "web" },
    estado: {
      type: String,
      enum: ["pendiente", "confirmada", "rechazada", "cancelada"],
      default: "pendiente",
    },
    precioTotal: { type: Number, default: 0 },
    notas: { type: String, default: "" },
  },
  { timestamps: true }
);

// Para buscar rápido si unas fechas chocan con otras de la misma cabaña
reservaSchema.index({ cabana: 1, desde: 1, hasta: 1 });
reservaSchema.index({ estado: 1, desde: 1 });

module.exports = mongoose.model("Reserva", reservaSchema);
