const lugarService = require("../services/lugar.service");

const listar = async (req, res, next) => {
  try {
    const items = await lugarService.listarTodos();
    res.json({ message: "Lugares obtenidos", items });
  } catch (error) {
    next(error);
  }
};

const crear = async (req, res, next) => {
  try {
    const lugar = await lugarService.crear(req.validatedBody);
    res.status(201).json({ message: "Lugar creado", lugar });
  } catch (error) {
    next(error);
  }
};

const editar = async (req, res, next) => {
  try {
    const lugar = await lugarService.editar(req.params.id, req.validatedBody);
    res.json({ message: "Lugar actualizado", lugar });
  } catch (error) {
    next(error);
  }
};

const subirFotos = async (req, res, next) => {
  try {
    const lugar = await lugarService.subirFotos(req.params.id, req.files);
    res.status(201).json({ message: "Fotos subidas", lugar });
  } catch (error) {
    next(error);
  }
};

const ordenarFotos = async (req, res, next) => {
  try {
    const lugar = await lugarService.ordenarFotos(req.params.id, req.validatedBody.orden);
    res.json({ message: "Orden de fotos actualizado", lugar });
  } catch (error) {
    next(error);
  }
};

const editarFoto = async (req, res, next) => {
  try {
    const lugar = await lugarService.editarFoto(req.params.id, req.params.fotoId, req.validatedBody.alt);
    res.json({ message: "Foto actualizada", lugar });
  } catch (error) {
    next(error);
  }
};

const borrarFoto = async (req, res, next) => {
  try {
    const lugar = await lugarService.borrarFoto(req.params.id, req.params.fotoId);
    res.json({ message: "Foto borrada", lugar });
  } catch (error) {
    next(error);
  }
};

module.exports = { listar, crear, editar, subirFotos, ordenarFotos, editarFoto, borrarFoto };
