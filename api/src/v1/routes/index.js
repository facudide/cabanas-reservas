const express = require("express");
const cabanaRoutes = require("./cabana.routes");

const router = express.Router({ mergeParams: true });

// Sirve para saber que la API está viva (y para el health check de Render)
router.get("/health", (req, res) => {
  res.json({ message: "ok" });
});

// Rutas públicas
router.use("/cabanas", cabanaRoutes);

module.exports = router;
