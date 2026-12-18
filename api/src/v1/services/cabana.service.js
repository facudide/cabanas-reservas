const Cabana = require("../models/cabana.model");

const cabanaService = {
  async listarActivas() {
    return Cabana.find({ activa: true }).sort({ nombre: 1 }).populate("lugar", "slug nombre");
  },

  async obtenerPorSlug(slug) {
    const cabana = await Cabana.findOne({ slug: slug.toLowerCase(), activa: true }).populate(
      "lugar",
      "slug nombre"
    );

    if (!cabana) {
      const error = new Error("Cabaña no encontrada");
      error.status = 404;
      throw error;
    }

    return cabana;
  },
};

module.exports = cabanaService;
