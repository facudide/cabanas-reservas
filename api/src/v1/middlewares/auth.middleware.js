const authService = require("../services/auth.service");

// Lee "Authorization: Bearer <token>" y deja { id, role } en req.user
const authenticateToken = (req, res, next) => {
  try {
    const [tipo, token] = (req.headers.authorization || "").split(" ");

    if (tipo !== "Bearer" || !token) {
      const error = new Error("Tenés que iniciar sesión");
      error.status = 401;
      throw error;
    }

    const { id, role } = authService.verificarToken(token);
    req.user = { id, role };
    next();
  } catch (error) {
    next(error);
  }
};

const authorizeRoles = (roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    const error = new Error("No tenés permiso para hacer esto");
    error.status = 403;
    return next(error);
  }
  next();
};

module.exports = { authenticateToken, authorizeRoles };
