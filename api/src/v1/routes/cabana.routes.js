const express = require("express");
const cabanaController = require("../controllers/cabana.controller");
const { reservaLimiter } = require("../middlewares/rateLimiter.middleware");

const router = express.Router({ mergeParams: true });

// Públicas: no piden login
router.get("/", cabanaController.listar);
router.get("/:id/disponibilidad", reservaLimiter, cabanaController.disponibilidad);
router.get("/:slug", cabanaController.obtener);

module.exports = router;
