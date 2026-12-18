// Crea (o actualiza) el usuario admin. Uso: npm run crear-admin -- dueno@mail.com "Nombre del dueño"
// La contraseña se pide por teclado y no se ve: así no queda en el historial de la terminal ni en el chat.
require("dotenv").config();
const readline = require("readline");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const User = require("../v1/models/user.model");

const pedirPassword = (pregunta) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    // Se oculta lo que se escribe: solo se muestra la pregunta
    rl._writeToOutput = (texto) => {
      if (texto.includes(pregunta)) rl.output.write(texto);
    };
    rl.question(pregunta, (respuesta) => {
      rl.close();
      process.stdout.write("\n");
      resolve(respuesta);
    });
  });

const run = async () => {
  const [email, nombre] = process.argv.slice(2);

  if (!email || !email.includes("@") || !nombre) {
    throw new Error('Uso: npm run crear-admin -- dueno@mail.com "Nombre del dueño"');
  }

  const password = await pedirPassword("Contraseña (mínimo 10 caracteres): ");
  const repetida = await pedirPassword("Repetila: ");

  if (password.length < 10) throw new Error("La contraseña tiene que tener al menos 10 caracteres");
  if (password !== repetida) throw new Error("Las contraseñas no coinciden");

  await connectDB();
  const passwordHash = await bcrypt.hash(password, 12);
  await User.findOneAndUpdate(
    { email: email.toLowerCase().trim() },
    { nombre: nombre.trim(), passwordHash, role: "admin" },
    { upsert: true, setDefaultsOnInsert: true }
  );

  console.log(`Listo: ${email.toLowerCase().trim()} ya puede iniciar sesión`);
};

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
