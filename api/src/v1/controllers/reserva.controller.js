const reservaService = require("../services/reserva.service");
const { formatReserva } = require("../utils/formatReserva");

const listar = async (req, res, next) => {
  try {
    const { items, totalPages, currentPage } = await reservaService.listar(req.query);
    res.json({
      message: "Reservas obtenidas",
      items: items.map(formatReserva),
      totalPages,
      currentPage,
    });
  } catch (error) {
    next(error);
  }
};

const obtener = async (req, res, next) => {
  try {
    const reserva = await reservaService.obtenerPorId(req.params.id);
    res.json({ message: "Reserva obtenida", reserva: formatReserva(reserva) });
  } catch (error) {
    next(error);
  }
};

const crear = async (req, res, next) => {
  try {
    const reserva = await reservaService.crear(req.validatedBody);
    const mensaje = reserva.tipo === "bloqueo" ? "Fechas bloqueadas" : "Reserva creada";
    res.status(201).json({ message: mensaje, reserva: formatReserva(reserva) });
  } catch (error) {
    next(error);
  }
};

const editar = async (req, res, next) => {
  try {
    const reserva = await reservaService.editar(req.params.id, req.validatedBody);
    res.json({ message: "Reserva actualizada", reserva: formatReserva(reserva) });
  } catch (error) {
    next(error);
  }
};

const cancelar = async (req, res, next) => {
  try {
    const reserva = await reservaService.cancelar(req.params.id);
    res.json({ message: "Reserva cancelada", reserva: formatReserva(reserva) });
  } catch (error) {
    next(error);
  }
};

module.exports = { listar, obtener, crear, editar, cancelar };
