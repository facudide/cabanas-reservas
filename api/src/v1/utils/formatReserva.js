const dia = (fecha) => fecha.toISOString().slice(0, 10);

// La reserva sale con las fechas como "AAAA-MM-DD" y la cabaña reducida, como pide el contrato.
// Espera la cabaña populada con su lugar (ver POPULAR_CABANA en reserva.service.js)
const formatReserva = (reserva) => {
  const cabana = reserva.cabana || {};

  return {
    id: reserva._id.toString(),
    cabana: {
      id: cabana._id ? cabana._id.toString() : undefined,
      nombre: cabana.nombre,
      slug: cabana.slug,
      lugar: cabana.lugar ? cabana.lugar.nombre : undefined,
    },
    tipo: reserva.tipo,
    desde: dia(reserva.desde),
    hasta: dia(reserva.hasta),
    noches: reserva.noches,
    estado: reserva.estado,
    cliente: reserva.cliente && reserva.cliente.nombre
      ? { nombre: reserva.cliente.nombre, telefono: reserva.cliente.telefono }
      : undefined,
    huespedes: reserva.huespedes,
    notas: reserva.notas,
    createdAt: reserva.createdAt,
  };
};

module.exports = { formatReserva };
