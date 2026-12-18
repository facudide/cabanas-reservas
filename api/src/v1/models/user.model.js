const mongoose = require("mongoose");

// Por ahora hay un solo usuario: el dueño que carga las reservas desde el panel
const userSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false para que nunca salga en una consulta común; el login lo pide a propósito
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["admin"], default: "admin" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
