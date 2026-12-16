// Carga cabañas de ejemplo para desarrollar. Uso: npm run seed
// Borra las cabañas y reservas que haya, así que no corre en producción.
require("dotenv").config();
const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const Cabana = require("../v1/models/cabana.model");
const Reserva = require("../v1/models/reserva.model");

const cabanas = [
  {
    slug: "rancho-del-arroyo",
    nombre: "Rancho del Arroyo",
    descripcionCorta: "Para 4, rodeado de verde",
    descripcion: "Texto de ejemplo: reemplazar por la descripción real.",
    capacidad: 4,
    dormitorios: 2,
    banos: 1,
    precioNoche: 3500,
    servicios: ["wifi", "parrillero", "cochera"],
  },
  {
    slug: "cabana-del-pinar",
    nombre: "Cabaña del Pinar",
    descripcionCorta: "Para 6, con galería",
    descripcion: "Texto de ejemplo: reemplazar por la descripción real.",
    capacidad: 6,
    dormitorios: 3,
    banos: 2,
    precioNoche: 5200,
    servicios: ["wifi", "parrillero", "aire acondicionado", "cochera"],
  },
  {
    slug: "casita-del-mirador",
    nombre: "Casita del Mirador",
    descripcionCorta: "Para 2, ideal en pareja",
    descripcion: "Texto de ejemplo: reemplazar por la descripción real.",
    capacidad: 2,
    dormitorios: 1,
    banos: 1,
    precioNoche: 2600,
    servicios: ["wifi", "parrillero"],
  },
];

const run = async () => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("El seed no corre en producción");
  }
  await connectDB();
  await Reserva.deleteMany({});
  await Cabana.deleteMany({});
  await Cabana.insertMany(cabanas);
  console.log(`Seed listo: ${cabanas.length} cabañas`);
};

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
