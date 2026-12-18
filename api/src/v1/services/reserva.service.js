const mongoose = require("mongoose");
const { isValidObjectId } = mongoose;
const Reserva = require("../models/reserva.model");
const Cabana = require("../models/cabana.model");
const solapamientoService = require("./solapamiento.service");

// La reserva siempre sale con la cabaña y el nombre de su lugar
const POPULAR_CABANA = {
  path: "cabana",
  select: "nombre slug lugar",
  populate: { path: "lugar", select: "nombre" },
};

const ESTADOS = ["activa", "cancelada", "todas"];

const lanzar = (mensaje, status) => {
  const error = new Error(mensaje);
  error.status = status;
  throw error;
};

const validarRango = (desde, hasta) => {
  if (hasta.getTime() <= desde.getTime()) {
    const error = new Error("La fecha de salida tiene que ser posterior a la de entrada");
    error.status = 400;
    throw error;
  }
};

// Dentro de la transacción: si hay una reserva o bloqueo activo que choque, no se deja pasar
const verificarLibre = async ({ cabanaId, desde, hasta, excluirId, session }) => {
  const ocupadas = await solapamientoService.buscarOcupadas({
    cabanaId,
    desde,
    hasta,
    excluirId,
    session,
  });

  if (ocupadas.length > 0) {
    const error = new Error("Esas fechas ya están ocupadas");
    error.status = 409;
    throw error;
  }
};

const reservaService = {
  async listar({ cabanaId, lugarId, estado = "activa", desde, hasta, page, limit }) {
    if (!ESTADOS.includes(estado)) {
      const error = new Error("El estado tiene que ser activa, cancelada o todas");
      error.status = 400;
      throw error;
    }
    if ((cabanaId && !isValidObjectId(cabanaId)) || (lugarId && !isValidObjectId(lugarId))) {
      const error = new Error("El id de la cabaña o del lugar no es válido");
      error.status = 400;
      throw error;
    }

    const filtro = {};
    if (estado !== "todas") filtro.estado = estado;

    if (lugarId) {
      const cabanas = await Cabana.find({
        lugar: lugarId,
        ...(cabanaId && { _id: cabanaId }),
      }).select("_id");
      filtro.cabana = { $in: cabanas.map((cabana) => cabana._id) };
    } else if (cabanaId) {
      filtro.cabana = cabanaId;
    }

    // Trae las que tocan la ventana pedida (misma regla de choque que el solapamiento)
    if (desde) filtro.hasta = { $gt: solapamientoService.parseFecha(desde) };
    if (hasta) filtro.desde = { $lt: solapamientoService.parseFecha(hasta) };

    const limite = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 50);
    const pagina = Math.max(parseInt(page, 10) || 1, 1);

    const [total, items] = await Promise.all([
      Reserva.countDocuments(filtro),
      Reserva.find(filtro)
        .sort({ desde: 1, _id: 1 })
        .skip((pagina - 1) * limite)
        .limit(limite)
        .populate(POPULAR_CABANA),
    ]);

    return { items, totalPages: Math.ceil(total / limite), currentPage: pagina };
  },

  async obtenerPorId(id) {
    const reserva = isValidObjectId(id)
      ? await Reserva.findById(id).populate(POPULAR_CABANA)
      : null;

    if (!reserva) {
      const error = new Error("Reserva no encontrada");
      error.status = 404;
      throw error;
    }

    return reserva;
  },

  async crear({ tipo, cabanaId, desde, hasta, cliente, huespedes, notas }) {
    const fechaDesde = solapamientoService.parseFecha(desde);
    const fechaHasta = solapamientoService.parseFecha(hasta);
    validarRango(fechaDesde, fechaHasta);

    if (!isValidObjectId(cabanaId)) {
      const error = new Error("El id de la cabaña no es válido");
      error.status = 400;
      throw error;
    }

    let creada;
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        // Primero se toca la cabaña: si dos dueños cargan a la vez, uno choca acá, la transacción
        // se reintenta y en la segunda vuelta ya ve la reserva del otro (y devuelve 409)
        const cabana = await Cabana.findOneAndUpdate(
          { _id: cabanaId, activa: true },
          { $inc: { reservasVersion: 1 } },
          { session }
        );
        if (!cabana) lanzar("Cabaña no encontrada", 404);

        await verificarLibre({ cabanaId, desde: fechaDesde, hasta: fechaHasta, session });

        const [reserva] = await Reserva.create(
          [
            {
              cabana: cabanaId,
              tipo,
              desde: fechaDesde,
              hasta: fechaHasta,
              noches: solapamientoService.contarNoches(fechaDesde, fechaHasta),
              cliente,
              huespedes,
              notas,
            },
          ],
          { session }
        );
        creada = reserva;
      });
    } finally {
      await session.endSession();
    }

    return this.obtenerPorId(creada._id.toString());
  },

  async editar(id, { desde, hasta, cliente, huespedes, notas }) {
    if (!isValidObjectId(id)) lanzar("Reserva no encontrada", 404);

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const reserva = await Reserva.findById(id).session(session);
        if (!reserva) lanzar("Reserva no encontrada", 404);
        if (reserva.estado === "cancelada") {
          lanzar("No se puede editar una reserva cancelada", 400);
        }
        if (cliente && reserva.tipo === "bloqueo") lanzar("Un bloqueo no lleva cliente", 400);

        const nuevoDesde = desde ? solapamientoService.parseFecha(desde) : reserva.desde;
        const nuevoHasta = hasta ? solapamientoService.parseFecha(hasta) : reserva.hasta;
        validarRango(nuevoDesde, nuevoHasta);

        const cambianFechas =
          nuevoDesde.getTime() !== reserva.desde.getTime() ||
          nuevoHasta.getTime() !== reserva.hasta.getTime();

        if (cambianFechas) {
          // Igual que al crear: se toca la cabaña antes de mirar, y la propia reserva no cuenta como choque
          await Cabana.updateOne(
            { _id: reserva.cabana },
            { $inc: { reservasVersion: 1 } },
            { session }
          );
          await verificarLibre({
            cabanaId: reserva.cabana,
            desde: nuevoDesde,
            hasta: nuevoHasta,
            excluirId: reserva._id,
            session,
          });
          reserva.desde = nuevoDesde;
          reserva.hasta = nuevoHasta;
          reserva.noches = solapamientoService.contarNoches(nuevoDesde, nuevoHasta);
        }

        // El cliente se reemplaza completo: el panel manda nombre y teléfono juntos
        if (cliente) reserva.cliente = cliente;
        if (huespedes !== undefined) reserva.huespedes = huespedes;
        if (notas !== undefined) reserva.notas = notas;

        await reserva.save({ session });
      });
    } finally {
      await session.endSession();
    }

    return this.obtenerPorId(id);
  },

  async cancelar(id) {
    if (!isValidObjectId(id)) lanzar("Reserva no encontrada", 404);

    // El filtro por estado hace que cancelar sea atómico: dos toques seguidos no la cancelan dos veces
    const cancelada = await Reserva.findOneAndUpdate(
      { _id: id, estado: "activa" },
      { estado: "cancelada" },
      { new: true }
    );

    if (!cancelada) {
      const existe = await Reserva.exists({ _id: id });
      if (!existe) lanzar("Reserva no encontrada", 404);
      lanzar("La reserva ya estaba cancelada", 400);
    }

    return this.obtenerPorId(id);
  },
};

module.exports = reservaService;
