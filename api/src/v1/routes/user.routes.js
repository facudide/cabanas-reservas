const express = require("express");
const userController = require("../controllers/user.controller");
const { authenticateToken, authorizeRoles } = require("../middlewares/auth.middleware");

const router = express.Router({ mergeParams: true });

router.get("/me", authenticateToken, authorizeRoles(["admin"]), userController.obtenerYo);

module.exports = router;
