const express = require("express");
const lugarController = require("../controllers/lugar.controller");

const router = express.Router({ mergeParams: true });

// Públicas: no piden login
router.get("/", lugarController.listar);
router.get("/:slug", lugarController.obtener);

module.exports = router;
