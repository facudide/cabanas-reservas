const Reserva = require("../models/reserva.model");

const MS_POR_DIA = 24 * 60 * 60 * 1000;

const solapamientoService = {
  // "2027-01-10" -> Date a medianoche UTC. Rechaza formatos raros y días que no existen (31 de febrero)
  parseFecha(texto) {
    const coincide = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto || "");
    const fecha = coincide
      ? new Date(Date.UTC(Number(coincide[1]), Number(coincide[2]) - 1, Number(coincide[3])))
      : null;
    const esReal = fecha && fecha.toISOString().slice(0, 10) === texto;

    if (!esReal) {
      const error = new Error("La fecha tiene que ser un día real con el formato AAAA-MM-DD");
      error.status = 400;
      throw error;
    }

    return fecha;
  },

  // Noches entre dos fechas (la noche de "hasta" no se cuenta)
  contarNoches(desde, hasta) {
    return Math.round((hasta.getTime() - desde.getTime()) / MS_POR_DIA);
  },

  // Fuente única de la regla de choque: nueva.desde < existente.hasta && nueva.hasta > existente.desde.
  // Solo bloquean las activas (reservas y bloqueos); las canceladas no.
  async buscarOcupadas({ cabanaId, desde, hasta, excluirId, session }) {
    const filtro = {
      cabana: cabanaId,
      estado: "activa",
      desde: { $lt: hasta },
      hasta: { $gt: desde },
    };
    if (excluirId) filtro._id = { $ne: excluirId };

    const consulta = Reserva.find(filtro).sort({ desde: 1 });
    if (session) consulta.session(session);
    return consulta;
  },
};

module.exports = solapamientoService;
