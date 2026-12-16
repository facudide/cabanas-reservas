const express = require("express");
const cabanaController = require("../controllers/cabana.controller");

const router = express.Router({ mergeParams: true });

// Públicas: no piden login
router.get("/", cabanaController.listar);
router.get("/:slug", cabanaController.obtener);

module.exports = router;
