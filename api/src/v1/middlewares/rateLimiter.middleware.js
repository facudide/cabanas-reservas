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

// Solicitudes de reserva desde la web pública
const reservaLimiter = crearLimiter(60, 10, "Demasiadas solicitudes. Probá de nuevo más tarde");

// Subida de fotos
const uploadLimiter = crearLimiter(15, 30, "Demasiadas subidas. Probá de nuevo en unos minutos");

module.exports = { authLimiter, reservaLimiter, uploadLimiter };
