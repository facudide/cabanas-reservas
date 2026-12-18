const cabanaService = require("../services/cabana.service");
const disponibilidadService = require("../services/disponibilidad.service");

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

const disponibilidad = async (req, res, next) => {
  try {
    const { desde, hasta } = req.query;
    const ocupado = await disponibilidadService.obtenerOcupado(req.params.id, desde, hasta);
    res.json({ message: "Disponibilidad obtenida", ocupado });
  } catch (error) {
    next(error);
  }
};

module.exports = { listar, obtener, disponibilidad };
