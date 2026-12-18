// Prueba de punta a punta contra la base y Cloudinary de verdad. Uso: npm run probar
// Levanta la API en un puerto libre, crea un admin y datos de prueba, recorre el flujo y borra todo al final.
// Usa lo que haya en api/.env: conviene correrlo contra una base de desarrollo, no contra la de producción.
require("dotenv").config();
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { v2: cloudinary } = require("cloudinary");
const { connectDB } = require("../config/db");
const app = require("../app");
const User = require("../v1/models/user.model");
const Lugar = require("../v1/models/lugar.model");
const Cabana = require("../v1/models/cabana.model");
const Reserva = require("../v1/models/reserva.model");

const VARIABLES = [
  "MONGODB_URI",
  "JWT_SECRET",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];

// Un PNG de 1x1 píxel, para probar la subida sin necesitar ninguna foto
const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

let fallos = 0;
let base;
let token;

const paso = async (nombre, fn) => {
  try {
    await fn();
    console.log(`  ✅ ${nombre}`);
  } catch (error) {
    fallos += 1;
    console.log(`  ❌ ${nombre}\n     ${error.message}`);
  }
};

const esperar = (condicion, detalle) => {
  if (!condicion) throw new Error(detalle);
};

// Llama a la API y devuelve { status, body }
const llamar = async (metodo, ruta, { cuerpo, formulario, conToken = true } = {}) => {
  const headers = {};
  if (conToken && token) headers.Authorization = `Bearer ${token}`;
  if (cuerpo) headers["Content-Type"] = "application/json";

  const respuesta = await fetch(`${base}${ruta}`, {
    method: metodo,
    headers,
    body: formulario || (cuerpo ? JSON.stringify(cuerpo) : undefined),
  });
  const texto = await respuesta.text();
  let body = null;
  try {
    body = JSON.parse(texto);
  } catch {
    body = { message: texto };
  }
  return { status: respuesta.status, body };
};

const reservaBody = (cabanaId, desde, hasta, extra = {}) => ({
  tipo: "reserva",
  cabanaId,
  desde,
  hasta,
  cliente: { nombre: "Cliente de prueba", telefono: "+59899000000" },
  ...extra,
});

const run = async () => {
  const faltan = VARIABLES.filter((nombre) => !process.env[nombre]);
  if (faltan.length > 0) {
    throw new Error(`Faltan estas variables en api/.env: ${faltan.join(", ")}`);
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  await connectDB();
  // Las transacciones no crean colecciones nuevas en Mongo viejos: las dejamos listas antes
  await Promise.all([User, Lugar, Cabana, Reserva].map((modelo) => modelo.createCollection()));
  await Promise.all([User, Lugar, Cabana, Reserva].map((modelo) => modelo.init()));

  const servidor = app.listen(0);
  base = `http://127.0.0.1:${servidor.address().port}/api/v1`;

  const marca = crypto.randomBytes(3).toString("hex");
  const password = crypto.randomBytes(18).toString("base64url");
  const creados = { user: null, lugar: null, cabana: null };

  console.log("\nProbando la API contra la base y Cloudinary reales...\n");

  try {
    const user = await User.create({
      nombre: "Admin de prueba",
      email: `prueba-${marca}@example.invalid`,
      passwordHash: await bcrypt.hash(password, 10),
      role: "admin",
    });
    creados.user = user._id;
    const email = user.email;

    console.log("Sesión");
    await paso("login con la contraseña correcta devuelve un token", async () => {
      const r = await llamar("POST", "/auth/login", { cuerpo: { email, password }, conToken: false });
      esperar(r.status === 200 && r.body.token, `status ${r.status}`);
      token = r.body.token;
    });
    await paso("login con contraseña mala responde 401", async () => {
      const r = await llamar("POST", "/auth/login", { cuerpo: { email, password: "mala-mala-mala" }, conToken: false });
      esperar(r.status === 401, `status ${r.status}`);
    });
    await paso("GET /users/me devuelve al admin sin la contraseña", async () => {
      const r = await llamar("GET", "/users/me");
      esperar(r.status === 200 && r.body.user.email === email, `status ${r.status}`);
      esperar(!JSON.stringify(r.body).includes("passwordHash"), "salió el hash de la contraseña");
    });
    await paso("sin token las reservas responden 401", async () => {
      const r = await llamar("GET", "/admin/reservas", { conToken: false });
      esperar(r.status === 401, `status ${r.status}`);
    });

    console.log("\nLugares y cabañas");
    await paso("crea un lugar con slug sin tildes", async () => {
      const r = await llamar("POST", "/admin/lugares", {
        cuerpo: { nombre: `Prueba automática ${marca}`, descripcionCorta: "Lugar de prueba" },
      });
      esperar(r.status === 201, `status ${r.status}: ${r.body.message}`);
      esperar(r.body.lugar.slug === `prueba-automatica-${marca}`, `slug ${r.body.lugar.slug}`);
      creados.lugar = r.body.lugar.id;
    });
    await paso("crea una cabaña dentro del lugar", async () => {
      const r = await llamar("POST", "/admin/cabanas", {
        cuerpo: { lugarId: creados.lugar, nombre: `Cabaña de prueba ${marca}`, capacidad: 4, servicios: ["wifi"] },
      });
      esperar(r.status === 201, `status ${r.status}: ${r.body.message}`);
      esperar(r.body.cabana.slug === `cabana-de-prueba-${marca}`, `slug ${r.body.cabana.slug}`);
      esperar(r.body.cabana.lugar.id === creados.lugar, "la cabaña no quedó en el lugar");
      creados.cabana = r.body.cabana.id;
    });
    await paso("la cabaña aparece en la web pública, y el lugar también", async () => {
      const cabana = await llamar("GET", `/cabanas/cabana-de-prueba-${marca}`, { conToken: false });
      const lugar = await llamar("GET", `/lugares/prueba-automatica-${marca}`, { conToken: false });
      esperar(cabana.status === 200, `cabaña: status ${cabana.status}`);
      esperar(lugar.status === 200 && lugar.body.cabanas.length === 1, `lugar: status ${lugar.status}`);
    });

    if (!creados.cabana) throw new Error("Sin cabaña no se puede seguir con las reservas");

    console.log("\nReservas");
    let idReservaA;
    await paso("marca una reserva del 10 al 14 de enero de 2030", async () => {
      const r = await llamar("POST", "/admin/reservas", { cuerpo: reservaBody(creados.cabana, "2030-01-10", "2030-01-14") });
      esperar(r.status === 201, `status ${r.status}: ${r.body.message}`);
      esperar(r.body.reserva.noches === 4, `noches ${r.body.reserva.noches}`);
      idReservaA = r.body.reserva.id;
    });
    await paso("otra que pisa esas fechas responde 409", async () => {
      const r = await llamar("POST", "/admin/reservas", { cuerpo: reservaBody(creados.cabana, "2030-01-12", "2030-01-16") });
      esperar(r.status === 409, `status ${r.status}`);
    });
    await paso("entrar el mismo día que sale la anterior (14 al 16) se permite", async () => {
      const r = await llamar("POST", "/admin/reservas", { cuerpo: reservaBody(creados.cabana, "2030-01-14", "2030-01-16") });
      esperar(r.status === 201, `status ${r.status}: ${r.body.message}`);
    });
    await paso("el bloqueo de fechas funciona y no lleva cliente", async () => {
      const r = await llamar("POST", "/admin/reservas", {
        cuerpo: { tipo: "bloqueo", cabanaId: creados.cabana, desde: "2030-02-01", hasta: "2030-02-03" },
      });
      esperar(r.status === 201 && r.body.reserva.tipo === "bloqueo", `status ${r.status}: ${r.body.message}`);
    });
    await paso("la disponibilidad pública muestra lo ocupado y ningún dato del cliente", async () => {
      const r = await llamar("GET", `/cabanas/${creados.cabana}/disponibilidad?desde=2030-01-01&hasta=2030-03-01`, {
        conToken: false,
      });
      esperar(r.status === 200, `status ${r.status}`);
      esperar(r.body.ocupado.length >= 2, `rangos: ${JSON.stringify(r.body.ocupado)}`);
      const texto = JSON.stringify(r.body);
      esperar(!texto.includes("Cliente de prueba") && !texto.includes("+5989900"), "se filtraron datos del cliente");
    });
    await paso("alargar la primera hasta el 15 choca con la segunda (409)", async () => {
      const r = await llamar("PATCH", `/admin/reservas/${idReservaA}`, { cuerpo: { hasta: "2030-01-15" } });
      esperar(r.status === 409, `status ${r.status}`);
    });
    await paso("editar solo las notas funciona", async () => {
      const r = await llamar("PATCH", `/admin/reservas/${idReservaA}`, { cuerpo: { notas: "Llegan a las 22" } });
      esperar(r.status === 200 && r.body.reserva.notas === "Llegan a las 22", `status ${r.status}`);
    });
    await paso("cancelar libera las fechas y se pueden volver a tomar", async () => {
      const cancelar = await llamar("PATCH", `/admin/reservas/${idReservaA}/cancelar`);
      esperar(cancelar.status === 200 && cancelar.body.reserva.estado === "cancelada", `cancelar: ${cancelar.status}`);
      const otraVez = await llamar("PATCH", `/admin/reservas/${idReservaA}/cancelar`);
      esperar(otraVez.status === 400, `cancelar dos veces: ${otraVez.status}`);
      const nueva = await llamar("POST", "/admin/reservas", { cuerpo: reservaBody(creados.cabana, "2030-01-10", "2030-01-14") });
      esperar(nueva.status === 201, `volver a reservar: ${nueva.status}`);
    });

    console.log("\nDoble carga (lo más importante)");
    await paso("6 pedidos a la vez por las mismas fechas: pasa uno solo, el resto 409 y ninguno falla", async () => {
      const respuestas = await Promise.all(
        Array.from({ length: 6 }, () =>
          llamar("POST", "/admin/reservas", { cuerpo: reservaBody(creados.cabana, "2030-03-01", "2030-03-05") })
        )
      );
      const estados = respuestas.map((r) => r.status).sort();
      const exitosas = estados.filter((s) => s === 201).length;
      const choques = estados.filter((s) => s === 409).length;
      esperar(exitosas === 1 && choques === 5, `estados: ${estados.join(", ")}`);
      const activas = await Reserva.countDocuments({
        cabana: creados.cabana,
        estado: "activa",
        desde: new Date("2030-03-01T00:00:00.000Z"),
      });
      esperar(activas === 1, `en la base quedaron ${activas} reservas activas para esas fechas`);
    });
    await paso("5 rondas más con fechas que se pisan a medias: nunca quedan reservas superpuestas", async () => {
      const ventanas = [
        ["2030-04-01", "2030-04-05"],
        ["2030-04-03", "2030-04-08"],
        ["2030-04-04", "2030-04-06"],
        ["2030-04-05", "2030-04-09"],
        ["2030-04-08", "2030-04-10"],
      ];
      const respuestas = await Promise.all(
        ventanas.map(([desde, hasta]) =>
          llamar("POST", "/admin/reservas", { cuerpo: reservaBody(creados.cabana, desde, hasta) })
        )
      );
      esperar(respuestas.every((r) => r.status === 201 || r.status === 409), `estados: ${respuestas.map((r) => r.status)}`);
      const abril = await Reserva.find({
        cabana: creados.cabana,
        estado: "activa",
        desde: { $gte: new Date("2030-04-01T00:00:00.000Z"), $lt: new Date("2030-05-01T00:00:00.000Z") },
      }).sort({ desde: 1 });
      for (let i = 1; i < abril.length; i += 1) {
        esperar(abril[i].desde.getTime() >= abril[i - 1].hasta.getTime(), "hay dos reservas superpuestas en la base");
      }
    });

    console.log("\nFotos (Cloudinary)");
    let fotoId;
    await paso("sube una foto y queda en la carpeta de la cabaña", async () => {
      const formulario = new FormData();
      formulario.append("fotos", new Blob([PNG_1X1], { type: "image/png" }), "prueba.png");
      const r = await llamar("POST", `/admin/cabanas/${creados.cabana}/fotos`, { formulario });
      esperar(r.status === 201, `status ${r.status}: ${r.body.message}`);
      const foto = r.body.cabana.fotos[0];
      esperar(foto.url.startsWith("https://res.cloudinary.com/"), `url ${foto.url}`);
      esperar(foto.alt === `Cabaña de prueba ${marca}`, `alt ${foto.alt}`);
      esperar(!JSON.stringify(r.body).includes("publicId"), "salió el publicId");
      fotoId = foto.id;
    });
    await paso("cambia el alt de la foto", async () => {
      const r = await llamar("PATCH", `/admin/cabanas/${creados.cabana}/fotos/${fotoId}`, { cuerpo: { alt: "Frente de la cabaña" } });
      esperar(r.status === 200 && r.body.cabana.fotos[0].alt === "Frente de la cabaña", `status ${r.status}`);
    });
    await paso("un archivo que no es imagen se rechaza con 400", async () => {
      const formulario = new FormData();
      formulario.append("fotos", new Blob(["hola"], { type: "text/plain" }), "nota.txt");
      const r = await llamar("POST", `/admin/cabanas/${creados.cabana}/fotos`, { formulario });
      esperar(r.status === 400, `status ${r.status}`);
    });
    await paso("borra la foto y también sale de Cloudinary", async () => {
      const antes = await Cabana.findById(creados.cabana);
      const publicId = antes.fotos[0].publicId;
      const r = await llamar("DELETE", `/admin/cabanas/${creados.cabana}/fotos/${fotoId}`);
      esperar(r.status === 200 && r.body.cabana.fotos.length === 0, `status ${r.status}`);
      let sigueAhi = true;
      let detalle = "";
      try {
        await cloudinary.api.resource(publicId);
      } catch (error) {
        // El SDK de Cloudinary rechaza con { error: { http_code, message } }, no con el código suelto
        const codigo = error.http_code || (error.error && error.error.http_code);
        sigueAhi = codigo !== 404;
        detalle = ` (Cloudinary respondió: ${codigo || "?"} ${(error.error && error.error.message) || error.message || ""})`;
      }
      esperar(!sigueAhi, `la foto sigue en Cloudinary${detalle}`);
    });
  } finally {
    console.log("\nLimpiando los datos de prueba...");
    try {
      if (creados.cabana) {
        const cabana = await Cabana.findById(creados.cabana);
        // Si algún paso falló antes de borrar la foto, no dejamos basura en Cloudinary
        for (const foto of (cabana && cabana.fotos) || []) {
          if (foto.publicId) await cloudinary.uploader.destroy(foto.publicId).catch(() => {});
        }
        await Reserva.deleteMany({ cabana: creados.cabana });
        await Cabana.deleteOne({ _id: creados.cabana });
      }
      if (creados.lugar) await Lugar.deleteOne({ _id: creados.lugar });
      if (creados.user) await User.deleteOne({ _id: creados.user });
      console.log("Listo, no quedó nada de la prueba.");
    } catch (error) {
      fallos += 1;
      console.log(`No pude limpiar todo (${error.message}). Buscá en la base "Prueba automática ${marca}" y borralo a mano.`);
    }
    servidor.close();
  }
};

run()
  .catch((error) => {
    fallos += 1;
    console.error(`\n${error.message}`);
  })
  .finally(async () => {
    await mongoose.disconnect();
    console.log(fallos === 0 ? "\n✅ Todo funcionó." : `\n❌ ${fallos} cosa(s) fallaron: pasame lo de arriba y lo arreglamos.`);
    process.exitCode = fallos === 0 ? 0 : 1;
  });
