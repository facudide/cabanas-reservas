const multer = require("multer");

const MAX_FOTOS = 10;
const MAX_MB = 8;
const TIPOS = ["image/jpeg", "image/png", "image/webp"];

const upload = multer({
  // En memoria: Render no guarda archivos, y de ahí salen directo a Cloudinary
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MB * 1024 * 1024, files: MAX_FOTOS },
  fileFilter: (req, file, cb) => {
    if (TIPOS.includes(file.mimetype)) return cb(null, true);

    const error = new Error("Las fotos tienen que ser JPG, PNG o WebP");
    error.status = 400;
    cb(error);
  },
}).array("fotos", MAX_FOTOS);

// Deja las fotos en req.files; los errores de multer salen en español y con 400
const uploadFotosMiddleware = (req, res, next) => {
  upload(req, res, (cause) => {
    if (!cause) {
      if (!req.files || req.files.length === 0) {
        const error = new Error("Mandá al menos una foto en el campo fotos");
        error.status = 400;
        return next(error);
      }
      return next();
    }

    const mensajes = {
      LIMIT_FILE_SIZE: `Cada foto puede pesar hasta ${MAX_MB} MB`,
      LIMIT_FILE_COUNT: `Podés subir hasta ${MAX_FOTOS} fotos por vez`,
      LIMIT_UNEXPECTED_FILE: `Las fotos van en el campo fotos, hasta ${MAX_FOTOS} por vez`,
    };

    if (mensajes[cause.code]) {
      const error = new Error(mensajes[cause.code]);
      error.status = 400;
      return next(error);
    }
    next(cause);
  });
};

module.exports = { uploadFotosMiddleware };
