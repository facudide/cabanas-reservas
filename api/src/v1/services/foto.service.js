const { v2: cloudinary } = require("cloudinary");

const configurar = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    // Es un error nuestro, no del usuario: sale como 500 genérico y el detalle queda en el log
    throw new Error("Faltan las variables de Cloudinary en el .env");
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
};

const subirArchivo = (buffer, carpeta) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: carpeta,
        resource_type: "image",
        // Cloudinary revisa el contenido real, no solo lo que dice el navegador
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
      },
      (error, resultado) => (error ? reject(error) : resolve(resultado))
    );
    stream.end(buffer);
  });

const buscarFoto = (doc, fotoId) => {
  const foto = doc.fotos.find((item) => item._id.toString() === fotoId);

  if (!foto) {
    const error = new Error("Foto no encontrada");
    error.status = 404;
    throw error;
  }

  return foto;
};

const fotoService = {
  // Sube las fotos y las deja al final del orden, con el nombre del lugar o la cabaña de alt
  async agregar(doc, archivos, carpeta) {
    configurar();

    const subidas = [];
    try {
      for (const archivo of archivos) {
        subidas.push(await subirArchivo(archivo.buffer, carpeta));
      }
    } catch (cause) {
      // Si falla una, no dejamos las otras huérfanas en Cloudinary
      await Promise.allSettled(subidas.map((subida) => cloudinary.uploader.destroy(subida.public_id)));

      if (cause && cause.http_code === 400) {
        const error = new Error("Una de las fotos no es una imagen válida (JPG, PNG o WebP)");
        error.status = 400;
        throw error;
      }
      throw cause;
    }

    const primerOrden = doc.fotos.length;
    subidas.forEach((subida, indice) => {
      doc.fotos.push({
        url: subida.secure_url,
        publicId: subida.public_id,
        alt: doc.nombre,
        orden: primerOrden + indice,
      });
    });

    await doc.save();
    return doc;
  },

  // "orden" tiene que traer todos los ids de las fotos y ninguno de más
  async ordenar(doc, orden) {
    const actuales = doc.fotos.map((foto) => foto._id.toString());
    const completo =
      orden.length === actuales.length &&
      new Set(orden).size === orden.length &&
      orden.every((id) => actuales.includes(id));

    if (!completo) {
      const error = new Error("El orden tiene que incluir todas las fotos, una sola vez cada una");
      error.status = 400;
      throw error;
    }

    doc.fotos.forEach((foto) => {
      foto.orden = orden.indexOf(foto._id.toString());
    });
    doc.fotos.sort((a, b) => a.orden - b.orden);

    await doc.save();
    return doc;
  },

  async cambiarAlt(doc, fotoId, alt) {
    buscarFoto(doc, fotoId).alt = alt;

    await doc.save();
    return doc;
  },

  async borrar(doc, fotoId) {
    const foto = buscarFoto(doc, fotoId);
    const publicId = foto.publicId;

    // Primero sale de la base (lo que ve la gente); después se limpia Cloudinary
    doc.fotos = doc.fotos.filter((item) => item._id.toString() !== fotoId);
    doc.fotos.forEach((item, indice) => {
      item.orden = indice;
    });
    await doc.save();

    if (publicId) {
      try {
        configurar();
        const respuesta = await cloudinary.uploader.destroy(publicId);
        // Cloudinary contesta { result: "ok" } cuando la borró; cualquier otra cosa es raro y queda en el log
        if (respuesta && respuesta.result !== "ok") {
          console.error(`Cloudinary no confirmó el borrado de ${publicId}: ${respuesta.result}`);
        }
      } catch (error) {
        // La foto ya no se muestra; si Cloudinary falla queda una imagen suelta, pero no se rompe el panel
        console.error("No se pudo borrar la foto de Cloudinary", error);
      }
    }

    return doc;
  },
};

module.exports = fotoService;
