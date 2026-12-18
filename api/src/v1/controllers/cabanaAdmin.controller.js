const cabanaService = require("../services/cabana.service");
const deployService = require("../services/deploy.service");

const listar = async (req, res, next) => {
  try {
    const items = await cabanaService.listarTodas({ lugarId: req.query.lugarId });
    res.json({ message: "Cabañas obtenidas", items });
  } catch (error) {
    next(error);
  }
};

const crear = async (req, res, next) => {
  try {
    const cabana = await cabanaService.crear(req.validatedBody);
    deployService.avisarCambio();
    res.status(201).json({ message: "Cabaña creada", cabana });
  } catch (error) {
    next(error);
  }
};

const editar = async (req, res, next) => {
  try {
    const cabana = await cabanaService.editar(req.params.id, req.validatedBody);
    deployService.avisarCambio();
    res.json({ message: "Cabaña actualizada", cabana });
  } catch (error) {
    next(error);
  }
};

const subirFotos = async (req, res, next) => {
  try {
    const cabana = await cabanaService.subirFotos(req.params.id, req.files);
    deployService.avisarCambio();
    res.status(201).json({ message: "Fotos subidas", cabana });
  } catch (error) {
    next(error);
  }
};

const ordenarFotos = async (req, res, next) => {
  try {
    const cabana = await cabanaService.ordenarFotos(req.params.id, req.validatedBody.orden);
    deployService.avisarCambio();
    res.json({ message: "Orden de fotos actualizado", cabana });
  } catch (error) {
    next(error);
  }
};

const editarFoto = async (req, res, next) => {
  try {
    const cabana = await cabanaService.editarFoto(req.params.id, req.params.fotoId, req.validatedBody.alt);
    deployService.avisarCambio();
    res.json({ message: "Foto actualizada", cabana });
  } catch (error) {
    next(error);
  }
};

const borrarFoto = async (req, res, next) => {
  try {
    const cabana = await cabanaService.borrarFoto(req.params.id, req.params.fotoId);
    deployService.avisarCambio();
    res.json({ message: "Foto borrada", cabana });
  } catch (error) {
    next(error);
  }
};

module.exports = { listar, crear, editar, subirFotos, ordenarFotos, editarFoto, borrarFoto };
