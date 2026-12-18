const express = require("express");
const authController = require("../controllers/auth.controller");
const { authLimiter } = require("../middlewares/rateLimiter.middleware");
const { validateBodyMiddleware } = require("../middlewares/validateBody.middleware");
const { loginSchema } = require("../validators/auth.validator");

const router = express.Router({ mergeParams: true });

// Pública: es la que entrega el token
router.post("/login", authLimiter, validateBodyMiddleware(loginSchema), authController.login);

module.exports = router;
