// Carga lugares, cabañas y algunas reservas de ejemplo para desarrollar. Uso: npm run seed
// Borra lo que haya, así que no corre en producción. Los nombres coinciden con los datos de ejemplo del front.
require("dotenv").config();
const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const Lugar = require("../v1/models/lugar.model");
const Cabana = require("../v1/models/cabana.model");
const Reserva = require("../v1/models/reserva.model");

const lugares = [
  {
    slug: "rancho-del-rio",
    nombre: "Rancho del río",
    descripcionCorta: "Cabañas a orillas del río, a la sombra de los sauces.",
    descripcion: "Texto de ejemplo: reemplazar por la descripción real.",
    ubicacion: "A orillas del río, a 5 minutos del pueblo.",
    orden: 0,
  },
  {
    slug: "chacra",
    nombre: "Chacra",
    descripcionCorta: "Cabañas de campo entre praderas y eucaliptos.",
    descripcion: "Texto de ejemplo: reemplazar por la descripción real.",
    ubicacion: "Por el camino rural, a 10 minutos del pueblo.",
    orden: 1,
  },
];

const cabanas = [
  {
    lugar: "rancho-del-rio",
    slug: "cabana-del-sauce",
    nombre: "Cabaña del Sauce",
    descripcionCorta: "Frente al río, con un muelle de madera.",
    capacidad: 4,
    dormitorios: 2,
    banos: 1,
    servicios: ["wifi", "parrillero", "aire acondicionado"],
  },
  {
    lugar: "rancho-del-rio",
    slug: "la-orilla",
    nombre: "La Orilla",
    descripcionCorta: "Un rincón para dos junto al agua.",
    capacidad: 2,
    dormitorios: 1,
    banos: 1,
    servicios: ["wifi", "parrillero", "hamaca paraguaya"],
  },
  {
    lugar: "chacra",
    slug: "la-casona",
    nombre: "La Casona",
    descripcionCorta: "Una casa amplia para venir en familia.",
    capacidad: 6,
    dormitorios: 3,
    banos: 2,
    servicios: ["wifi", "parrillero", "cochera", "aire acondicionado"],
  },
  {
    lugar: "chacra",
    slug: "la-pradera",
    nombre: "La Pradera",
    descripcionCorta: "Una cabaña de madera con vista al campo.",
    capacidad: 2,
    dormitorios: 1,
    banos: 1,
    servicios: ["parrillero", "cochera", "cocina equipada"],
  },
];

// Día de hoy + n días, a medianoche UTC
const enDias = (n) => {
  const hoy = new Date();
  return new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate() + n));
};

const run = async () => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("El seed no corre en producción");
  }
  await connectDB();
  await Reserva.deleteMany({});
  await Cabana.deleteMany({});
  await Lugar.deleteMany({});

  const lugaresCreados = await Lugar.insertMany(lugares);
  const idPorSlug = Object.fromEntries(lugaresCreados.map((lugar) => [lugar.slug, lugar._id]));

  const cabanasCreadas = await Cabana.insertMany(
    cabanas.map((cabana) => ({ ...cabana, lugar: idPorSlug[cabana.lugar] }))
  );

  // Algunas fechas ocupadas para ver el calendario con datos
  const sauce = cabanasCreadas.find((cabana) => cabana.slug === "cabana-del-sauce");
  const casona = cabanasCreadas.find((cabana) => cabana.slug === "la-casona");
  await Reserva.insertMany([
    { cabana: sauce._id, desde: enDias(5), hasta: enDias(9), noches: 4, cliente: { nombre: "Ejemplo Uno" } },
    { cabana: sauce._id, desde: enDias(9), hasta: enDias(12), noches: 3, cliente: { nombre: "Ejemplo Dos" } },
    { cabana: sauce._id, tipo: "bloqueo", desde: enDias(20), hasta: enDias(23), noches: 3, notas: "Mantenimiento" },
    { cabana: casona._id, desde: enDias(14), hasta: enDias(18), noches: 4, cliente: { nombre: "Ejemplo Tres" } },
  ]);

  console.log(`Seed listo: ${lugares.length} lugares, ${cabanas.length} cabañas, 4 reservas de ejemplo`);
};

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
