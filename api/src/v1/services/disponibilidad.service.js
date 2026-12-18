const { isValidObjectId } = require("mongoose");
const Cabana = require("../models/cabana.model");
const solapamientoService = require("./solapamiento.service");

const MAX_DIAS_VENTANA = 366;

const aTexto = (fecha) => fecha.toISOString().slice(0, 10);

const disponibilidadService = {
  // Rangos ocupados de una cabaña en una ventana de fechas. Nunca devuelve datos de clientes
  async obtenerOcupado(cabanaId, desdeTexto, hastaTexto) {
    if (!isValidObjectId(cabanaId)) {
      const error = new Error("Cabaña no encontrada");
      error.status = 404;
      throw error;
    }

    const desde = solapamientoService.parseFecha(desdeTexto);
    const hasta = solapamientoService.parseFecha(hastaTexto);
    const dias = solapamientoService.contarNoches(desde, hasta);

    if (dias < 1) {
      const error = new Error("La fecha final tiene que ser posterior a la inicial");
      error.status = 400;
      throw error;
    }

    if (dias > MAX_DIAS_VENTANA) {
      const error = new Error("Podés consultar hasta 12 meses por vez");
      error.status = 400;
      throw error;
    }

    const cabana = await Cabana.findOne({ _id: cabanaId, activa: true });

    if (!cabana) {
      const error = new Error("Cabaña no encontrada");
      error.status = 404;
      throw error;
    }

    const reservas = await solapamientoService.buscarOcupadas({ cabanaId, desde, hasta });

    // Se unen los rangos que se pisan para que el calendario no distinga reservas de bloqueos
    const rangos = [];
    reservas.forEach((reserva) => {
      const ultimo = rangos[rangos.length - 1];
      if (ultimo && reserva.desde < ultimo.hasta) {
        if (reserva.hasta > ultimo.hasta) ultimo.hasta = reserva.hasta;
      } else {
        rangos.push({ desde: reserva.desde, hasta: reserva.hasta });
      }
    });

    return rangos.map((rango) => ({ desde: aTexto(rango.desde), hasta: aTexto(rango.hasta) }));
  },
};

module.exports = disponibilidadService;
