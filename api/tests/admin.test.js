const request = require("supertest");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "un-secreto-de-prueba-de-al-menos-32-caracteres";
process.env.CLOUDINARY_CLOUD_NAME = "demo";
process.env.CLOUDINARY_API_KEY = "key";
process.env.CLOUDINARY_API_SECRET = "secret";

jest.mock("cloudinary", () => ({
  v2: {
    config: jest.fn(),
    uploader: { upload_stream: jest.fn(), destroy: jest.fn() },
  },
}));
jest.mock("../src/v1/services/deploy.service");
jest.mock("../src/v1/models/lugar.model");
jest.mock("../src/v1/models/cabana.model");
const { v2: cloudinary } = require("cloudinary");
const deployService = require("../src/v1/services/deploy.service");
const Lugar = require("../src/v1/models/lugar.model");
const Cabana = require("../src/v1/models/cabana.model");
const app = require("../src/app");

const LUGAR_ID = "664f1c2e8b1e4a0012345678";
const CABANA_ID = "665f1c2e8b1e4a0012345678";
const admin = `Bearer ${jwt.sign({ id: "u1", role: "admin" }, process.env.JWT_SECRET)}`;
const otroRol = `Bearer ${jwt.sign({ id: "u2", role: "cliente" }, process.env.JWT_SECRET)}`;

// Imita una consulta de Mongoose: se encadena y se resuelve al hacer await
const consulta = (resultado) => {
  const q = {
    sort: jest.fn(() => q),
    populate: jest.fn(() => q),
    then: (ok, fail) => Promise.resolve(resultado).then(ok, fail),
  };
  return q;
};

// Un lugar o una cabaña con dos fotos; toJSON imita lo que hace el modelo real
const docConFotos = (extra = {}) => ({
  _id: CABANA_ID,
  nombre: "Cabaña del Sauce",
  slug: "cabana-del-sauce",
  fotos: [
    { _id: "f1", url: "https://res.cloudinary.com/demo/1.jpg", publicId: "p1", alt: "Una", orden: 0 },
    { _id: "f2", url: "https://res.cloudinary.com/demo/2.jpg", publicId: "p2", alt: "Dos", orden: 1 },
  ],
  save: jest.fn().mockResolvedValue(),
  toJSON() {
    return {
      id: this._id,
      nombre: this.nombre,
      slug: this.slug,
      fotos: this.fotos.map((f) => ({ id: f._id, url: f.url, alt: f.alt, orden: f.orden })),
    };
  },
  ...extra,
});

let subidas;
beforeEach(() => {
  subidas = 0;
  cloudinary.uploader.upload_stream.mockImplementation((opciones, cb) => ({
    end: () => {
      subidas += 1;
      cb(null, { secure_url: `https://res.cloudinary.com/demo/nueva-${subidas}.jpg`, public_id: `nueva-${subidas}` });
    },
  }));
  cloudinary.uploader.destroy.mockResolvedValue({ result: "ok" });
});

afterEach(() => {
  jest.resetAllMocks();
});

describe("acceso", () => {
  it.each([
    ["get", "/api/v1/admin/lugares"],
    ["post", "/api/v1/admin/lugares"],
    ["get", "/api/v1/admin/cabanas"],
    ["post", `/api/v1/admin/cabanas/${CABANA_ID}/fotos`],
    ["delete", `/api/v1/admin/cabanas/${CABANA_ID}/fotos/f1`],
  ])("%s %s sin sesión responde 401 y con otro rol 403", async (metodo, ruta) => {
    const sinToken = await request(app)[metodo](ruta);
    const conOtroRol = await request(app)[metodo](ruta).set("Authorization", otroRol);

    expect(sinToken.status).toBe(401);
    expect(conOtroRol.status).toBe(403);
    expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
  });
});

describe("lugares del admin", () => {
  it("lista todos, también los inactivos", async () => {
    Lugar.find.mockReturnValue(consulta([docConFotos({ nombre: "Rancho del río" })]));

    const res = await request(app).get("/api/v1/admin/lugares").set("Authorization", admin);

    expect(res.status).toBe(200);
    expect(Lugar.find).toHaveBeenCalledWith();
    expect(res.body.items).toHaveLength(1);
  });

  it("crea el lugar con el slug sacado del nombre (sin tildes)", async () => {
    Lugar.exists.mockResolvedValue(null);
    Lugar.create.mockImplementation(async (datos) => datos);

    const res = await request(app)
      .post("/api/v1/admin/lugares")
      .set("Authorization", admin)
      .send({ nombre: "Rancho del río", descripcionCorta: "A orillas del río", slug: "intento-de-colarse" });

    expect(res.status).toBe(201);
    expect(Lugar.create).toHaveBeenCalledWith({
      nombre: "Rancho del río",
      descripcionCorta: "A orillas del río",
      slug: "rancho-del-rio",
    });
  });

  it("si el slug ya existe agrega -2", async () => {
    Lugar.exists.mockResolvedValueOnce({ _id: "x" }).mockResolvedValueOnce(null);
    Lugar.create.mockImplementation(async (datos) => datos);

    await request(app).post("/api/v1/admin/lugares").set("Authorization", admin).send({ nombre: "La Chacra" });

    expect(Lugar.create.mock.calls[0][0].slug).toBe("la-chacra-2");
  });

  it("responde 400 si falta el nombre o no tiene letras", async () => {
    const sinNombre = await request(app).post("/api/v1/admin/lugares").set("Authorization", admin).send({});
    const sinLetras = await request(app)
      .post("/api/v1/admin/lugares")
      .set("Authorization", admin)
      .send({ nombre: "¿¿??" });

    expect(sinNombre.status).toBe(400);
    expect(sinNombre.body.message).toBe("El nombre es obligatorio");
    expect(sinLetras.status).toBe(400);
    expect(sinLetras.body.message).toBe("El nombre tiene que tener letras o números");
    expect(Lugar.create).not.toHaveBeenCalled();
  });

  it("edita sin tocar el slug y puede desactivarlo", async () => {
    const doc = docConFotos({ nombre: "Rancho", slug: "rancho" });
    Lugar.findById.mockResolvedValue(doc);

    const res = await request(app)
      .patch(`/api/v1/admin/lugares/${LUGAR_ID}`)
      .set("Authorization", admin)
      .send({ activo: false, orden: 2, slug: "otro" });

    expect(res.status).toBe(200);
    expect(doc.activo).toBe(false);
    expect(doc.orden).toBe(2);
    expect(doc.slug).toBe("rancho");
    expect(doc.save).toHaveBeenCalled();
  });

  it("responde 400 si no hay nada para cambiar, 400 si la descripción corta es muy larga y 404 si no existe", async () => {
    Lugar.findById.mockResolvedValue(null);

    const vacio = await request(app).patch(`/api/v1/admin/lugares/${LUGAR_ID}`).set("Authorization", admin).send({});
    const larga = await request(app)
      .patch(`/api/v1/admin/lugares/${LUGAR_ID}`)
      .set("Authorization", admin)
      .send({ descripcionCorta: "x".repeat(161) });
    const inexistente = await request(app)
      .patch(`/api/v1/admin/lugares/${LUGAR_ID}`)
      .set("Authorization", admin)
      .send({ nombre: "Nuevo" });
    const invalido = await request(app).patch("/api/v1/admin/lugares/abc").set("Authorization", admin).send({ nombre: "Nuevo" });

    expect(vacio.status).toBe(400);
    expect(larga.status).toBe(400);
    expect(inexistente.status).toBe(404);
    expect(invalido.status).toBe(404);
  });
});

describe("cabañas del admin", () => {
  const cuerpo = (extra = {}) => ({
    lugarId: LUGAR_ID,
    nombre: "Cabaña del Sauce",
    capacidad: 4,
    dormitorios: 2,
    servicios: ["wifi", "parrillero"],
    ...extra,
  });

  it("crea la cabaña con slug sin tildes y la devuelve con su lugar", async () => {
    Lugar.findById.mockResolvedValue({ _id: LUGAR_ID });
    Cabana.exists.mockResolvedValue(null);
    Cabana.create.mockResolvedValue({ _id: CABANA_ID });
    Cabana.findById.mockImplementation(() => consulta(docConFotos()));

    const res = await request(app).post("/api/v1/admin/cabanas").set("Authorization", admin).send(cuerpo());

    expect(res.status).toBe(201);
    expect(Cabana.exists).toHaveBeenCalledWith({ slug: "cabana-del-sauce" });
    expect(Cabana.create).toHaveBeenCalledWith({
      nombre: "Cabaña del Sauce",
      capacidad: 4,
      dormitorios: 2,
      servicios: ["wifi", "parrillero"],
      slug: "cabana-del-sauce",
      lugar: LUGAR_ID,
    });
  });

  it("el slug es único en toda la web: si existe agrega -2", async () => {
    Lugar.findById.mockResolvedValue({ _id: LUGAR_ID });
    Cabana.exists.mockResolvedValueOnce({ _id: "otra" }).mockResolvedValueOnce(null);
    Cabana.create.mockResolvedValue({ _id: CABANA_ID });
    Cabana.findById.mockImplementation(() => consulta(docConFotos()));

    await request(app).post("/api/v1/admin/cabanas").set("Authorization", admin).send(cuerpo());

    expect(Cabana.create.mock.calls[0][0].slug).toBe("cabana-del-sauce-2");
  });

  it("responde 404 si el lugar no existe o el id es inválido", async () => {
    Lugar.findById.mockResolvedValue(null);

    const inexistente = await request(app).post("/api/v1/admin/cabanas").set("Authorization", admin).send(cuerpo());
    const invalido = await request(app)
      .post("/api/v1/admin/cabanas")
      .set("Authorization", admin)
      .send(cuerpo({ lugarId: "abc" }));

    expect(inexistente.status).toBe(404);
    expect(inexistente.body.message).toBe("Lugar no encontrado");
    expect(invalido.status).toBe(404);
    expect(Cabana.create).not.toHaveBeenCalled();
  });

  it.each([
    ["la capacidad es 0", cuerpo({ capacidad: 0 }), "La capacidad tiene que ser de al menos 1 persona"],
    ["falta la capacidad", cuerpo({ capacidad: undefined }), "La capacidad es obligatoria"],
    ["hay un servicio repetido", cuerpo({ servicios: ["wifi", "wifi"] }), "Hay un servicio repetido"],
    ["los baños son negativos", cuerpo({ banos: -1 }), "Los baños no pueden ser negativos"],
  ])("responde 400 si %s", async (_caso, body, mensaje) => {
    const res = await request(app).post("/api/v1/admin/cabanas").set("Authorization", admin).send(body);

    expect(res.status).toBe(400);
    expect(res.body.message).toContain(mensaje);
    expect(Cabana.create).not.toHaveBeenCalled();
  });

  it("lista todas y filtra por lugar", async () => {
    Cabana.find.mockReturnValue(consulta([docConFotos()]));

    const res = await request(app).get(`/api/v1/admin/cabanas?lugarId=${LUGAR_ID}`).set("Authorization", admin);
    const invalido = await request(app).get("/api/v1/admin/cabanas?lugarId=abc").set("Authorization", admin);

    expect(res.status).toBe(200);
    expect(Cabana.find).toHaveBeenCalledWith({ lugar: LUGAR_ID });
    expect(invalido.status).toBe(400);
  });

  it("edita y la puede desactivar, pero no cambiarla de lugar", async () => {
    const doc = docConFotos();
    Cabana.findById.mockImplementation(() => consulta(doc));

    const res = await request(app)
      .patch(`/api/v1/admin/cabanas/${CABANA_ID}`)
      .set("Authorization", admin)
      .send({ activa: false, capacidad: 6, lugarId: "otro", slug: "otro" });

    expect(res.status).toBe(200);
    expect(doc.activa).toBe(false);
    expect(doc.capacidad).toBe(6);
    expect(doc.lugarId).toBeUndefined();
    expect(doc.slug).toBe("cabana-del-sauce");
    expect(doc.save).toHaveBeenCalled();
  });
});

describe("aviso a Vercel", () => {
  it("avisa al editar un lugar, al crear una cabaña y al borrar una foto, pero no al listar", async () => {
    Lugar.find.mockReturnValue(consulta([]));
    Lugar.findById.mockResolvedValue(docConFotos());
    Lugar.exists.mockResolvedValue(null);
    Lugar.create.mockImplementation(async (datos) => datos);
    Cabana.findById.mockImplementation(() => consulta(docConFotos()));

    await request(app).get("/api/v1/admin/lugares").set("Authorization", admin);
    expect(deployService.avisarCambio).not.toHaveBeenCalled();

    await request(app).post("/api/v1/admin/lugares").set("Authorization", admin).send({ nombre: "La Chacra" });
    await request(app).patch(`/api/v1/admin/lugares/${LUGAR_ID}`).set("Authorization", admin).send({ orden: 1 });
    await request(app).delete(`/api/v1/admin/cabanas/${CABANA_ID}/fotos/f1`).set("Authorization", admin);
    expect(deployService.avisarCambio).toHaveBeenCalledTimes(3);
  });

  it("no avisa si el cambio falla", async () => {
    Lugar.findById.mockResolvedValue(null);

    const res = await request(app).patch(`/api/v1/admin/lugares/${LUGAR_ID}`).set("Authorization", admin).send({ orden: 1 });

    expect(res.status).toBe(404);
    expect(deployService.avisarCambio).not.toHaveBeenCalled();
  });
});

describe("fotos", () => {
  const foto = (nombre = "foto.jpg", tipo = "image/jpeg") => [Buffer.from("imagen"), { filename: nombre, contentType: tipo }];

  it("sube las fotos a la carpeta de la cabaña, al final del orden y con el nombre de alt", async () => {
    const doc = docConFotos();
    Cabana.findById.mockImplementation(() => consulta(doc));

    const res = await request(app)
      .post(`/api/v1/admin/cabanas/${CABANA_ID}/fotos`)
      .set("Authorization", admin)
      .attach("fotos", ...foto("a.jpg"))
      .attach("fotos", ...foto("b.png", "image/png"));

    expect(res.status).toBe(201);
    expect(cloudinary.uploader.upload_stream).toHaveBeenCalledTimes(2);
    expect(cloudinary.uploader.upload_stream.mock.calls[0][0]).toMatchObject({
      folder: "pedacito-de-pueblo/cabanas/cabana-del-sauce",
      allowed_formats: ["jpg", "jpeg", "png", "webp"],
    });
    expect(doc.fotos).toHaveLength(4);
    expect(doc.fotos[2]).toMatchObject({
      url: "https://res.cloudinary.com/demo/nueva-1.jpg",
      publicId: "nueva-1",
      alt: "Cabaña del Sauce",
      orden: 2,
    });
    expect(doc.fotos[3].orden).toBe(3);
    expect(doc.save).toHaveBeenCalled();
    // El id interno de Cloudinary no sale en la respuesta
    expect(JSON.stringify(res.body)).not.toContain("publicId");
  });

  it("las de un lugar van a la carpeta del lugar", async () => {
    Lugar.findById.mockResolvedValue(docConFotos({ nombre: "Rancho del río", slug: "rancho-del-rio" }));

    const res = await request(app)
      .post(`/api/v1/admin/lugares/${LUGAR_ID}/fotos`)
      .set("Authorization", admin)
      .attach("fotos", ...foto());

    expect(res.status).toBe(201);
    expect(cloudinary.uploader.upload_stream.mock.calls[0][0].folder).toBe("pedacito-de-pueblo/lugares/rancho-del-rio");
    expect(res.body.lugar.fotos).toHaveLength(3);
  });

  it("responde 400 sin fotos, con un tipo que no es imagen, demasiado pesadas o demasiadas", async () => {
    Cabana.findById.mockImplementation(() => consulta(docConFotos()));
    const ruta = `/api/v1/admin/cabanas/${CABANA_ID}/fotos`;

    const sinFotos = await request(app).post(ruta).set("Authorization", admin);
    const pdf = await request(app)
      .post(ruta)
      .set("Authorization", admin)
      .attach("fotos", ...foto("a.pdf", "application/pdf"));
    const pesada = await request(app)
      .post(ruta)
      .set("Authorization", admin)
      .attach("fotos", Buffer.alloc(8 * 1024 * 1024 + 1), { filename: "grande.jpg", contentType: "image/jpeg" });
    let muchas = request(app).post(ruta).set("Authorization", admin);
    for (let i = 0; i < 11; i += 1) muchas = muchas.attach("fotos", ...foto(`${i}.jpg`));
    const demasiadas = await muchas;

    expect(sinFotos.status).toBe(400);
    expect(sinFotos.body.message).toBe("Mandá al menos una foto en el campo fotos");
    expect(pdf.status).toBe(400);
    expect(pdf.body.message).toBe("Las fotos tienen que ser JPG, PNG o WebP");
    expect(pesada.status).toBe(400);
    expect(pesada.body.message).toBe("Cada foto puede pesar hasta 8 MB");
    expect(demasiadas.status).toBe(400);
    expect(demasiadas.body.message).toBe("Podés subir hasta 10 fotos por vez");
    expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
  });

  it("si Cloudinary rechaza una imagen responde 400 y borra las que ya había subido", async () => {
    const doc = docConFotos();
    Cabana.findById.mockImplementation(() => consulta(doc));
    cloudinary.uploader.upload_stream
      .mockImplementationOnce((opciones, cb) => ({ end: () => cb(null, { secure_url: "https://x/1.jpg", public_id: "ok-1" }) }))
      .mockImplementationOnce((opciones, cb) => ({ end: () => cb({ http_code: 400, message: "Invalid image file" }) }));

    const res = await request(app)
      .post(`/api/v1/admin/cabanas/${CABANA_ID}/fotos`)
      .set("Authorization", admin)
      .attach("fotos", ...foto("a.jpg"))
      .attach("fotos", ...foto("rota.jpg"));

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Una de las fotos no es una imagen válida (JPG, PNG o WebP)");
    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith("ok-1");
    expect(doc.save).not.toHaveBeenCalled();
    expect(doc.fotos).toHaveLength(2);
  });

  it("si faltan las variables de Cloudinary responde 500 genérico sin contar qué falta", async () => {
    Cabana.findById.mockImplementation(() => consulta(docConFotos()));
    const original = process.env.CLOUDINARY_API_SECRET;
    delete process.env.CLOUDINARY_API_SECRET;
    const consola = jest.spyOn(console, "error").mockImplementation(() => {});

    const res = await request(app)
      .post(`/api/v1/admin/cabanas/${CABANA_ID}/fotos`)
      .set("Authorization", admin)
      .attach("fotos", ...foto());

    process.env.CLOUDINARY_API_SECRET = original;
    consola.mockRestore();
    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Error interno del servidor");
  });

  it("reordena las fotos", async () => {
    const doc = docConFotos();
    Cabana.findById.mockImplementation(() => consulta(doc));

    const res = await request(app)
      .patch(`/api/v1/admin/cabanas/${CABANA_ID}/fotos/orden`)
      .set("Authorization", admin)
      .send({ orden: ["f2", "f1"] });

    expect(res.status).toBe(200);
    expect(res.body.cabana.fotos.map((f) => f.id)).toEqual(["f2", "f1"]);
    expect(res.body.cabana.fotos.map((f) => f.orden)).toEqual([0, 1]);
    expect(doc.save).toHaveBeenCalled();
  });

  it.each([
    ["falta una foto", ["f1"]],
    ["sobra una foto que no existe", ["f1", "f2", "f3"]],
    ["hay una repetida", ["f1", "f1"]],
    ["es otra foto", ["f1", "f9"]],
  ])("responde 400 al reordenar si %s", async (_caso, orden) => {
    const doc = docConFotos();
    Cabana.findById.mockImplementation(() => consulta(doc));

    const res = await request(app)
      .patch(`/api/v1/admin/cabanas/${CABANA_ID}/fotos/orden`)
      .set("Authorization", admin)
      .send({ orden });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("El orden tiene que incluir todas las fotos, una sola vez cada una");
    expect(doc.save).not.toHaveBeenCalled();
  });

  it("cambia el alt de una foto", async () => {
    const doc = docConFotos();
    Lugar.findById.mockResolvedValue(doc);

    const res = await request(app)
      .patch(`/api/v1/admin/lugares/${LUGAR_ID}/fotos/f2`)
      .set("Authorization", admin)
      .send({ alt: "El río al atardecer" });
    const vacio = await request(app)
      .patch(`/api/v1/admin/lugares/${LUGAR_ID}/fotos/f2`)
      .set("Authorization", admin)
      .send({ alt: "" });
    const inexistente = await request(app)
      .patch(`/api/v1/admin/lugares/${LUGAR_ID}/fotos/f9`)
      .set("Authorization", admin)
      .send({ alt: "Algo" });

    expect(res.status).toBe(200);
    expect(doc.fotos[1].alt).toBe("El río al atardecer");
    expect(vacio.status).toBe(400);
    expect(inexistente.status).toBe(404);
  });

  it("borra la foto de la base y de Cloudinary, y renumera el orden", async () => {
    const doc = docConFotos();
    Cabana.findById.mockImplementation(() => consulta(doc));

    const res = await request(app)
      .delete(`/api/v1/admin/cabanas/${CABANA_ID}/fotos/f1`)
      .set("Authorization", admin);

    expect(res.status).toBe(200);
    expect(doc.fotos.map((f) => f._id)).toEqual(["f2"]);
    expect(doc.fotos[0].orden).toBe(0);
    expect(doc.save).toHaveBeenCalled();
    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith("p1");
  });

  it("si Cloudinary falla al borrar igual responde 200 (la foto ya no se muestra)", async () => {
    const doc = docConFotos();
    Lugar.findById.mockResolvedValue(doc);
    cloudinary.uploader.destroy.mockRejectedValue(new Error("sin conexión"));
    const consola = jest.spyOn(console, "error").mockImplementation(() => {});

    const res = await request(app)
      .delete(`/api/v1/admin/lugares/${LUGAR_ID}/fotos/f2`)
      .set("Authorization", admin);

    consola.mockRestore();
    expect(res.status).toBe(200);
    expect(doc.fotos).toHaveLength(1);
  });

  it("si Cloudinary no confirma el borrado lo deja en el log pero responde 200", async () => {
    const doc = docConFotos();
    Cabana.findById.mockImplementation(() => consulta(doc));
    cloudinary.uploader.destroy.mockResolvedValue({ result: "not found" });
    const consola = jest.spyOn(console, "error").mockImplementation(() => {});

    const res = await request(app)
      .delete(`/api/v1/admin/cabanas/${CABANA_ID}/fotos/f1`)
      .set("Authorization", admin);

    expect(res.status).toBe(200);
    expect(consola).toHaveBeenCalledWith("Cloudinary no confirmó el borrado de p1: not found");
    consola.mockRestore();
  });

  it("responde 404 si la foto no existe", async () => {
    Cabana.findById.mockImplementation(() => consulta(docConFotos()));

    const res = await request(app)
      .delete(`/api/v1/admin/cabanas/${CABANA_ID}/fotos/f9`)
      .set("Authorization", admin);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Foto no encontrada");
    expect(cloudinary.uploader.destroy).not.toHaveBeenCalled();
  });
});
