const lugarService = require("../services/lugar.service");

const listar = async (req, res, next) => {
  try {
    const items = await lugarService.listarActivos();
    res.json({ message: "Lugares obtenidos", items });
  } catch (error) {
    next(error);
  }
};

const obtener = async (req, res, next) => {
  try {
    const { lugar, cabanas } = await lugarService.obtenerPorSlug(req.params.slug);
    res.json({ message: "Lugar obtenido", lugar, cabanas });
  } catch (error) {
    next(error);
  }
};

module.exports = { listar, obtener };
