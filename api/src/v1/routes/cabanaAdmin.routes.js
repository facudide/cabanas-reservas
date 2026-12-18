const express = require("express");
const controller = require("../controllers/cabanaAdmin.controller");
const { authenticateToken, authorizeRoles } = require("../middlewares/auth.middleware");
const { validateBodyMiddleware } = require("../middlewares/validateBody.middleware");
const { uploadLimiter } = require("../middlewares/rateLimiter.middleware");
const { uploadFotosMiddleware } = require("../middlewares/upload.middleware");
const { crearCabanaAdminSchema, editarCabanaAdminSchema } = require("../validators/cabana.validator");
const { ordenFotosSchema, editarFotoSchema } = require("../validators/foto.validator");

const router = express.Router({ mergeParams: true });

// Todo esto es del admin, así que se pide la sesión una sola vez acá arriba
router.use(authenticateToken);

router.get("/", authorizeRoles(["admin"]), controller.listar);
router.post("/", authorizeRoles(["admin"]), validateBodyMiddleware(crearCabanaAdminSchema), controller.crear);
router.patch("/:id", authorizeRoles(["admin"]), validateBodyMiddleware(editarCabanaAdminSchema), controller.editar);

// Fotos: las rutas con /fotos van después de /:id
router.post(
  "/:id/fotos",
  uploadLimiter,
  authorizeRoles(["admin"]),
  uploadFotosMiddleware,
  controller.subirFotos
);
// "orden" va antes que /:fotoId para que no lo tome como un id de foto
router.patch(
  "/:id/fotos/orden",
  authorizeRoles(["admin"]),
  validateBodyMiddleware(ordenFotosSchema),
  controller.ordenarFotos
);
router.patch(
  "/:id/fotos/:fotoId",
  authorizeRoles(["admin"]),
  validateBodyMiddleware(editarFotoSchema),
  controller.editarFoto
);
router.delete("/:id/fotos/:fotoId", authorizeRoles(["admin"]), controller.borrarFoto);

module.exports = router;
