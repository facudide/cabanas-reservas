// Espera de unos segundos para juntar varias ediciones seguidas (subir 10 fotos son 1 aviso, no 10 builds)
const ESPERA_MS = 60 * 1000;

let temporizador = null;

const llamarHook = async () => {
  try {
    const respuesta = await fetch(process.env.VERCEL_DEPLOY_HOOK_URL, { method: "POST" });
    if (!respuesta.ok) {
      console.error(`El deploy hook de Vercel respondió ${respuesta.status}`);
    }
  } catch (error) {
    // Que falle el aviso no puede romper la edición del dueño: queda en el log y listo
    console.error("No se pudo avisar a Vercel", error);
  }
};

const deployService = {
  // Se llama después de guardar un cambio en lugares, cabañas o fotos (las reservas no regeneran páginas).
  // Sin VERCEL_DEPLOY_HOOK_URL (en local, por ejemplo) no hace nada.
  avisarCambio() {
    if (!process.env.VERCEL_DEPLOY_HOOK_URL) return;
    if (temporizador) clearTimeout(temporizador);

    temporizador = setTimeout(() => {
      temporizador = null;
      llamarHook();
    }, ESPERA_MS);
    // Para que el temporizador no impida cerrar el proceso (scripts y tests)
    temporizador.unref();
  },
};

module.exports = deployService;
