// Último middleware: todo error que llega con next(error) sale acá con { message }
const errorMiddleware = (error, req, res, next) => {
  const status = error.status || 500;

  if (status === 500) {
    // El detalle de un error inesperado se loguea, pero nunca se le muestra al cliente
    console.error(error);
  }

  res.status(status).json({
    message: status === 500 ? "Error interno del servidor" : error.message,
  });
};

module.exports = { errorMiddleware };
