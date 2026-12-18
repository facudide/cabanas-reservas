const Lugar = require("../models/lugar.model");
const Cabana = require("../models/cabana.model");

const lugarService = {
  async listarActivos() {
    return Lugar.find({ activo: true }).sort({ orden: 1, nombre: 1 });
  },

  // El lugar con sus cabañas activas
  async obtenerPorSlug(slug) {
    const lugar = await Lugar.findOne({ slug: slug.toLowerCase(), activo: true });

    if (!lugar) {
      const error = new Error("Lugar no encontrado");
      error.status = 404;
      throw error;
    }

    const cabanas = await Cabana.find({ lugar: lugar._id, activa: true })
      .sort({ nombre: 1 })
      .populate("lugar", "slug nombre");

    return { lugar, cabanas };
  },
};

module.exports = lugarService;
