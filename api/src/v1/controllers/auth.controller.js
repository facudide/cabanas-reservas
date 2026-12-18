const authService = require("../services/auth.service");
const { formatUser } = require("../utils/formatUser");

const login = async (req, res, next) => {
  try {
    const { email, password } = req.validatedBody;
    const { token, user } = await authService.login(email, password);
    res.json({ message: "Sesión iniciada", token, user: formatUser(user) });
  } catch (error) {
    next(error);
  }
};

module.exports = { login };
