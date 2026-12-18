const express = require("express");
const reservaController = require("../controllers/reserva.controller");
const { authenticateToken, authorizeRoles } = require("../middlewares/auth.middleware");
const { validateBodyMiddleware } = require("../middlewares/validateBody.middleware");
const {
  crearReservaAdminSchema,
  editarReservaAdminSchema,
} = require("../validators/reserva.validator");

const router = express.Router({ mergeParams: true });

// Todo lo de reservas es del admin, así que se pide la sesión una sola vez acá arriba
router.use(authenticateToken);

router.get("/", authorizeRoles(["admin"]), reservaController.listar);
router.get("/:id", authorizeRoles(["admin"]), reservaController.obtener);
router.post(
  "/",
  authorizeRoles(["admin"]),
  validateBodyMiddleware(crearReservaAdminSchema),
  reservaController.crear
);
router.patch(
  "/:id/cancelar",
  authorizeRoles(["admin"]),
  reservaController.cancelar
);
router.patch(
  "/:id",
  authorizeRoles(["admin"]),
  validateBodyMiddleware(editarReservaAdminSchema),
  reservaController.editar
);

module.exports = router;
