const Lugar = require("../models/lugar.model");
const Cabana = require("../models/cabana.model");
const { isValidObjectId } = require("mongoose");
const { slugUnico } = require("../utils/slug");
const fotoService = require("./foto.service");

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

// Lo de acá abajo es del panel del admin
const lugarAdminService = {
  async listarTodos() {
    return Lugar.find().sort({ orden: 1, nombre: 1 });
  },

  async obtenerPorId(id) {
    const lugar = isValidObjectId(id) ? await Lugar.findById(id) : null;

    if (!lugar) {
      const error = new Error("Lugar no encontrado");
      error.status = 404;
      throw error;
    }

    return lugar;
  },

  async crear(datos) {
    const slug = await slugUnico(Lugar, datos.nombre);
    return Lugar.create({ ...datos, slug });
  },

  async editar(id, datos) {
    const lugar = await this.obtenerPorId(id);
    Object.assign(lugar, datos);
    await lugar.save();
    return lugar;
  },

  async subirFotos(id, archivos) {
    const lugar = await this.obtenerPorId(id);
    return fotoService.agregar(lugar, archivos, `pedacito-de-pueblo/lugares/${lugar.slug}`);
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

module.exports = { ...lugarService, ...lugarAdminService };
