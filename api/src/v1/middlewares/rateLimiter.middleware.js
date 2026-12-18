const rateLimit = require("express-rate-limit");

const crearLimiter = (windowMinutes, max, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message },
  });

// Login del admin: pocos intentos para frenar fuerza bruta
const authLimiter = crearLimiter(15, 10, "Demasiados intentos. Probá de nuevo en unos minutos");

// Consultas públicas de disponibilidad (el calendario hace una por cabaña que se mira)
const reservaLimiter = crearLimiter(15, 120, "Demasiadas consultas. Probá de nuevo en unos minutos");

// Subida de fotos
const uploadLimiter = crearLimiter(15, 30, "Demasiadas subidas. Probá de nuevo en unos minutos");

module.exports = { authLimiter, reservaLimiter, uploadLimiter };
