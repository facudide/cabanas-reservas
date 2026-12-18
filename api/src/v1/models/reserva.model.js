const mongoose = require("mongoose");

// Solo las cargan los dueños desde el panel (los clientes consultan por WhatsApp)
const reservaSchema = new mongoose.Schema(
  {
    cabana: { type: mongoose.Schema.Types.ObjectId, ref: "Cabana", required: true },
    // "bloqueo" es una fecha tomada por los dueños (mantenimiento, uso propio): no tiene cliente
    tipo: { type: String, enum: ["reserva", "bloqueo"], default: "reserva" },
    // Fechas sin hora (medianoche UTC): desde = entrada, hasta = salida
    desde: { type: Date, required: true },
    hasta: { type: Date, required: true },
    noches: { type: Number, required: true, min: 1 },
    estado: { type: String, enum: ["activa", "cancelada"], default: "activa" },
    // El cliente y los huéspedes son opcionales: a veces solo quieren marcar el día
    cliente: {
      nombre: { type: String },
      telefono: { type: String },
    },
    huespedes: { type: Number, min: 1 },
    notas: { type: String, default: "" },
  },
  { timestamps: true }
);

// Para buscar rápido si unas fechas chocan con otras de la misma cabaña
reservaSchema.index({ cabana: 1, estado: 1, desde: 1, hasta: 1 });

module.exports = mongoose.model("Reserva", reservaSchema);
