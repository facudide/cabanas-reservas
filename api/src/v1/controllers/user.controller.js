const authService = require("../services/auth.service");
const { formatUser } = require("../utils/formatUser");

const obtenerYo = async (req, res, next) => {
  try {
    const user = await authService.obtenerPorId(req.user.id);
    res.json({ message: "Usuario obtenido", user: formatUser(user) });
  } catch (error) {
    next(error);
  }
};

module.exports = { obtenerYo };
