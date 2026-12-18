const express = require("express");
const lugarRoutes = require("./lugar.routes");
const cabanaRoutes = require("./cabana.routes");
const authRoutes = require("./auth.routes");
const userRoutes = require("./user.routes");
const reservaRoutes = require("./reserva.routes");
const lugarAdminRoutes = require("./lugarAdmin.routes");
const cabanaAdminRoutes = require("./cabanaAdmin.routes");

const router = express.Router({ mergeParams: true });

// Sirve para saber que la API está viva (y para el health check de Render)
router.get("/health", (req, res) => {
  res.json({ message: "ok" });
});

// Rutas públicas
router.use("/lugares", lugarRoutes);
router.use("/cabanas", cabanaRoutes);
router.use("/auth", authRoutes);

// Rutas con sesión (cada una pide el token en su router)
router.use("/users", userRoutes);
router.use("/admin/reservas", reservaRoutes);
router.use("/admin/lugares", lugarAdminRoutes);
router.use("/admin/cabanas", cabanaAdminRoutes);

module.exports = router;
