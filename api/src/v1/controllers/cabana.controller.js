const cabanaService = require("../services/cabana.service");

const listar = async (req, res, next) => {
  try {
    const items = await cabanaService.listarActivas();
    res.json({ message: "Cabañas obtenidas", items });
  } catch (error) {
    next(error);
  }
};

const obtener = async (req, res, next) => {
  try {
    const cabana = await cabanaService.obtenerPorSlug(req.params.slug);
    res.json({ message: "Cabaña obtenida", cabana });
  } catch (error) {
    next(error);
  }
};

module.exports = { listar, obtener };
