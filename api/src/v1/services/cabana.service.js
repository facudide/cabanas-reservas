const Cabana = require("../models/cabana.model");
const Lugar = require("../models/lugar.model");
const { isValidObjectId } = require("mongoose");
const { slugUnico } = require("../utils/slug");
const fotoService = require("./foto.service");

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

// Lo de acá abajo es del panel del admin
const POPULAR_LUGAR = ["lugar", "slug nombre"];

const cabanaAdminService = {
  async listarTodas({ lugarId } = {}) {
    if (lugarId && !isValidObjectId(lugarId)) {
      const error = new Error("El id del lugar no es válido");
      error.status = 400;
      throw error;
    }

    return Cabana.find(lugarId ? { lugar: lugarId } : {})
      .sort({ nombre: 1 })
      .populate(...POPULAR_LUGAR);
  },

  async obtenerPorId(id) {
    const cabana = isValidObjectId(id)
      ? await Cabana.findById(id).populate(...POPULAR_LUGAR)
      : null;

    if (!cabana) {
      const error = new Error("Cabaña no encontrada");
      error.status = 404;
      throw error;
    }

    return cabana;
  },

  async crear({ lugarId, ...datos }) {
    const lugar = isValidObjectId(lugarId) ? await Lugar.findById(lugarId) : null;

    if (!lugar) {
      const error = new Error("Lugar no encontrado");
      error.status = 404;
      throw error;
    }

    const slug = await slugUnico(Cabana, datos.nombre);
    const cabana = await Cabana.create({ ...datos, slug, lugar: lugar._id });
    return this.obtenerPorId(cabana._id.toString());
  },

  async editar(id, datos) {
    const cabana = await this.obtenerPorId(id);
    Object.assign(cabana, datos);
    await cabana.save();
    return cabana;
  },

  async subirFotos(id, archivos) {
    const cabana = await this.obtenerPorId(id);
    return fotoService.agregar(cabana, archivos, `pedacito-de-pueblo/cabanas/${cabana.slug}`);
  },

  async ordenarFotos(id, orden) {
    return fotoService.ordenar(await this.obtenerPorId(id), orden);
  },

  async editarFoto(id, fotoId, alt) {
    return fotoService.cambiarAlt(await this.obtenerPorId(id), fotoId, alt);
  },

  async borrarFoto(id, fotoId) {
    return fotoService.borrar(await this.obtenerPorId(id), fotoId);
  },
};

module.exports = { ...cabanaService, ...cabanaAdminService };
