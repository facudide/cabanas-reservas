const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { isValidObjectId } = require("mongoose");
const User = require("../models/user.model");

// Hash de mentira: si el email no existe igual se compara contra este, así tarda lo mismo
// y no se puede averiguar qué emails están registrados midiendo la demora
const HASH_FALSO = bcrypt.hashSync("no-es-una-contraseña-real", 12);

const secreto = () => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    const error = new Error("Falta JWT_SECRET (mínimo 32 caracteres) en el .env");
    error.status = 500;
    throw error;
  }
  return process.env.JWT_SECRET;
};

const authService = {
  async login(email, password) {
    const user = await User.findOne({ email }).select("+passwordHash");
    const coincide = await bcrypt.compare(password, user ? user.passwordHash : HASH_FALSO);

    if (!user || !coincide) {
      const error = new Error("Email o contraseña incorrectos");
      error.status = 401;
      throw error;
    }

    const token = jwt.sign({ id: user._id.toString(), role: user.role }, secreto(), {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });

    return { token, user };
  },

  verificarToken(token) {
    try {
      return jwt.verify(token, secreto());
    } catch (cause) {
      if (cause.status) throw cause;
      const error = new Error("La sesión venció. Volvé a iniciar sesión");
      error.status = 401;
      throw error;
    }
  },

  async obtenerPorId(id) {
    const user = isValidObjectId(id) ? await User.findById(id) : null;

    if (!user) {
      const error = new Error("La sesión no es válida. Volvé a iniciar sesión");
      error.status = 401;
      throw error;
    }

    return user;
  },
};

module.exports = authService;
