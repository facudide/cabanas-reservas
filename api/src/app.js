const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const routes = require("./v1/routes");
const { errorMiddleware } = require("./v1/middlewares/error.middleware");

const app = express();

// Detrás de Render/Vercel la IP real viene en el header, si no el rate limit ve siempre la misma
app.set("trust proxy", 1);

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json({ limit: "100kb" }));

app.use("/api/v1", routes);

app.use((req, res, next) => {
  const error = new Error("Ruta no encontrada");
  error.status = 404;
  next(error);
});

app.use(errorMiddleware);

module.exports = app;
