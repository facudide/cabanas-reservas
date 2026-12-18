const request = require("supertest");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

process.env.JWT_SECRET = "un-secreto-de-prueba-de-al-menos-32-caracteres";

jest.mock("../src/v1/models/reserva.model");
jest.mock("../src/v1/models/cabana.model");
const Reserva = require("../src/v1/models/reserva.model");
const Cabana = require("../src/v1/models/cabana.model");
const app = require("../src/app");

const CABANA_ID = "665f1c2e8b1e4a0012345678";
const RESERVA_ID = "666f1c2e8b1e4a0012345678";
const LUGAR_ID = "664f1c2e8b1e4a0012345678";

const admin = `Bearer ${jwt.sign({ id: "u1", role: "admin" }, process.env.JWT_SECRET)}`;
const otroRol = `Bearer ${jwt.sign({ id: "u2", role: "cliente" }, process.env.JWT_SECRET)}`;

// Imita una consulta de Mongoose: se puede encadenar y se resuelve al hacer await
const consulta = (resultado) => {
  const q = {
    sort: jest.fn(() => q),
    skip: jest.fn(() => q),
    limit: jest.fn(() => q),
    select: jest.fn(() => q),
    populate: jest.fn(() => q),
    session: jest.fn(() => q),
    then: (ok, fail) => Promise.resolve(resultado).then(ok, fail),
  };
  return q;
};

const reservaDoc = (extra = {}) => ({
  _id: RESERVA_ID,
  cabana: {
    _id: CABANA_ID,
    nombre: "Cabaña del Sauce",
    slug: "cabana-del-sauce",
    lugar: { nombre: "Rancho del río" },
  },
  tipo: "reserva",
  desde: new Date("2027-01-10T00:00:00.000Z"),
  hasta: new Date("2027-01-14T00:00:00.000Z"),
  noches: 4,
  estado: "activa",
  cliente: { nombre: "Ana Pérez", telefono: "+59899123456" },
  huespedes: 3,
  notas: "Llegan tarde",
  createdAt: new Date("2026-12-16T18:00:00.000Z"),
  save: jest.fn().mockResolvedValue(),
  ...extra,
});

let orden;

beforeEach(() => {
  orden = [];
  jest.spyOn(mongoose, "startSession").mockResolvedValue({
    withTransaction: async (fn) => fn(),
    endSession: jest.fn(),
  });
  // Para comprobar el orden: primero se toca la cabaña y recién después se mira si está libre
  Cabana.findOneAndUpdate.mockImplementation(async () => {
    orden.push("version");
    return { _id: CABANA_ID };
  });
  Cabana.updateOne.mockImplementation(async () => {
    orden.push("version");
  });
  Reserva.find.mockImplementation(() => {
    orden.push("chequeo");
    return consulta([]);
  });
});

afterEach(() => {
  jest.resetAllMocks();
  jest.restoreAllMocks();
});

const cuerpo = (extra = {}) => ({
  tipo: "reserva",
  cabanaId: CABANA_ID,
  desde: "2027-01-10",
  hasta: "2027-01-14",
  cliente: { nombre: "Ana Pérez", telefono: "+59899123456" },
  huespedes: 3,
  ...extra,
});

describe("acceso", () => {
  it("sin sesión responde 401 y con otro rol 403", async () => {
    const sinToken = await request(app).get("/api/v1/admin/reservas");
    const conOtroRol = await request(app).get("/api/v1/admin/reservas").set("Authorization", otroRol);

    expect(sinToken.status).toBe(401);
    expect(conOtroRol.status).toBe(403);
    expect(Reserva.find).not.toHaveBeenCalled();
  });
});

describe("POST /admin/reservas", () => {
  it("crea la reserva: toca la cabaña antes de chequear y todo en la misma transacción", async () => {
    Reserva.create.mockResolvedValue([reservaDoc()]);
    Reserva.findById.mockImplementation(() => consulta(reservaDoc()));

    const res = await request(app)
      .post("/api/v1/admin/reservas")
      .set("Authorization", admin)
      .send(cuerpo());

    expect(res.status).toBe(201);
    expect(orden).toEqual(["version", "chequeo"]);
    expect(Cabana.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: CABANA_ID, activa: true },
      { $inc: { reservasVersion: 1 } },
      expect.objectContaining({ session: expect.anything() })
    );
    // Se guarda con fechas de medianoche UTC y las noches contadas
    const [[datos], opciones] = Reserva.create.mock.calls[0];
    expect(datos.desde.toISOString()).toBe("2027-01-10T00:00:00.000Z");
    expect(datos.hasta.toISOString()).toBe("2027-01-14T00:00:00.000Z");
    expect(datos.noches).toBe(4);
    expect(opciones.session).toBeDefined();
    // Y sale con la forma del contrato
    expect(res.body.message).toBe("Reserva creada");
    expect(res.body.reserva).toMatchObject({
      id: RESERVA_ID,
      cabana: { id: CABANA_ID, nombre: "Cabaña del Sauce", slug: "cabana-del-sauce", lugar: "Rancho del río" },
      desde: "2027-01-10",
      hasta: "2027-01-14",
      noches: 4,
      estado: "activa",
      cliente: { nombre: "Ana Pérez", telefono: "+59899123456" },
    });
  });

  it("usa la regla de choque: entra el día que sale otra no cuenta como choque", async () => {
    Reserva.create.mockResolvedValue([reservaDoc()]);
    Reserva.findById.mockImplementation(() => consulta(reservaDoc()));

    await request(app).post("/api/v1/admin/reservas").set("Authorization", admin).send(cuerpo());

    const filtro = Reserva.find.mock.calls[0][0];
    expect(filtro.estado).toBe("activa");
    expect(filtro.desde).toEqual({ $lt: new Date("2027-01-14T00:00:00.000Z") });
    expect(filtro.hasta).toEqual({ $gt: new Date("2027-01-10T00:00:00.000Z") });
  });

  it("responde 409 si las fechas chocan y no crea nada", async () => {
    Reserva.find.mockImplementation(() => consulta([reservaDoc()]));

    const res = await request(app)
      .post("/api/v1/admin/reservas")
      .set("Authorization", admin)
      .send(cuerpo());

    expect(res.status).toBe(409);
    expect(res.body.message).toBe("Esas fechas ya están ocupadas");
    expect(Reserva.create).not.toHaveBeenCalled();
  });

  it("responde 404 si la cabaña no existe o está desactivada", async () => {
    Cabana.findOneAndUpdate.mockResolvedValue(null);

    const res = await request(app)
      .post("/api/v1/admin/reservas")
      .set("Authorization", admin)
      .send(cuerpo());

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Cabaña no encontrada");
    expect(Reserva.create).not.toHaveBeenCalled();
  });

  it("crea un bloqueo sin cliente", async () => {
    Reserva.create.mockResolvedValue([reservaDoc({ tipo: "bloqueo", cliente: undefined })]);
    Reserva.findById.mockImplementation(() =>
      consulta(reservaDoc({ tipo: "bloqueo", cliente: undefined }))
    );

    const res = await request(app)
      .post("/api/v1/admin/reservas")
      .set("Authorization", admin)
      .send({ tipo: "bloqueo", cabanaId: CABANA_ID, desde: "2027-02-01", hasta: "2027-02-03" });

    expect(res.status).toBe(201);
    expect(res.body.message).toBe("Fechas bloqueadas");
    expect(res.body.reserva.tipo).toBe("bloqueo");
    expect(res.body.reserva.cliente).toBeUndefined();
  });

  it.each([
    ["la salida es igual a la entrada", cuerpo({ hasta: "2027-01-10" }), "La fecha de salida tiene que ser posterior a la de entrada"],
    ["la salida es anterior a la entrada", cuerpo({ hasta: "2027-01-05" }), "La fecha de salida tiene que ser posterior a la de entrada"],
    ["el día no existe (31 de febrero)", cuerpo({ desde: "2027-02-31", hasta: "2027-03-03" }), "La fecha tiene que ser un día real con el formato AAAA-MM-DD"],
    ["la fecha tiene otro formato", cuerpo({ desde: "10/01/2027" }), "La fecha tiene que tener el formato AAAA-MM-DD"],
    ["falta la cabaña", cuerpo({ cabanaId: undefined }), "Elegí una cabaña"],
    ["el id de la cabaña no es válido", cuerpo({ cabanaId: "abc" }), "El id de la cabaña no es válido"],
    ["el bloqueo trae cliente", cuerpo({ tipo: "bloqueo" }), "Un bloqueo no lleva cliente"],
    ["las notas son larguísimas", cuerpo({ notas: "x".repeat(501) }), "Las notas pueden tener hasta 500 caracteres"],
    ["el cliente no tiene nombre", cuerpo({ cliente: { telefono: "099" } }), "El nombre del cliente es obligatorio"],
  ])("responde 400 si %s", async (_caso, body, mensaje) => {
    const res = await request(app).post("/api/v1/admin/reservas").set("Authorization", admin).send(body);

    expect(res.status).toBe(400);
    expect(res.body.message).toContain(mensaje);
    expect(Reserva.create).not.toHaveBeenCalled();
  });
});

describe("GET /admin/reservas", () => {
  it("trae solo las activas por defecto, paginadas y con el cliente", async () => {
    const q = consulta([reservaDoc()]);
    Reserva.find.mockReturnValue(q);
    Reserva.countDocuments.mockResolvedValue(45);

    const res = await request(app).get("/api/v1/admin/reservas?limit=500").set("Authorization", admin);

    expect(res.status).toBe(200);
    expect(Reserva.find).toHaveBeenCalledWith({ estado: "activa" });
    expect(q.limit).toHaveBeenCalledWith(50);
    expect(res.body).toMatchObject({ totalPages: 1, currentPage: 1 });
    expect(res.body.items[0].cliente.nombre).toBe("Ana Pérez");
  });

  it("filtra por lugar, cabaña, estado y ventana de fechas", async () => {
    const q = consulta([]);
    Reserva.find.mockReturnValue(q);
    Reserva.countDocuments.mockResolvedValue(0);
    Cabana.find.mockReturnValue(consulta([{ _id: CABANA_ID }]));

    const res = await request(app)
      .get(`/api/v1/admin/reservas?lugarId=${LUGAR_ID}&estado=todas&desde=2027-01-01&hasta=2027-02-01&page=2&limit=10`)
      .set("Authorization", admin);

    expect(res.status).toBe(200);
    expect(Reserva.find).toHaveBeenCalledWith({
      cabana: { $in: [CABANA_ID] },
      hasta: { $gt: new Date("2027-01-01T00:00:00.000Z") },
      desde: { $lt: new Date("2027-02-01T00:00:00.000Z") },
    });
    expect(q.skip).toHaveBeenCalledWith(10);
    expect(q.limit).toHaveBeenCalledWith(10);
  });

  it("responde 400 con un estado o un id inválido", async () => {
    const estado = await request(app).get("/api/v1/admin/reservas?estado=rara").set("Authorization", admin);
    const id = await request(app).get("/api/v1/admin/reservas?cabanaId=abc").set("Authorization", admin);

    expect(estado.status).toBe(400);
    expect(id.status).toBe(400);
  });
});

describe("GET /admin/reservas/:id", () => {
  it("devuelve la reserva", async () => {
    Reserva.findById.mockImplementation(() => consulta(reservaDoc()));

    const res = await request(app).get(`/api/v1/admin/reservas/${RESERVA_ID}`).set("Authorization", admin);

    expect(res.status).toBe(200);
    expect(res.body.reserva.id).toBe(RESERVA_ID);
  });

  it("responde 404 si el id es inválido o no existe", async () => {
    Reserva.findById.mockImplementation(() => consulta(null));

    const invalido = await request(app).get("/api/v1/admin/reservas/abc").set("Authorization", admin);
    const inexistente = await request(app).get(`/api/v1/admin/reservas/${RESERVA_ID}`).set("Authorization", admin);

    expect(invalido.status).toBe(404);
    expect(inexistente.status).toBe(404);
  });
});

describe("PATCH /admin/reservas/:id", () => {
  it("si cambian las fechas toca la cabaña, vuelve a chequear sin contar la propia reserva y guarda", async () => {
    const doc = reservaDoc();
    Reserva.findById.mockImplementation(() => consulta(doc));

    const res = await request(app)
      .patch(`/api/v1/admin/reservas/${RESERVA_ID}`)
      .set("Authorization", admin)
      .send({ hasta: "2027-01-16" });

    expect(res.status).toBe(200);
    expect(orden).toEqual(["version", "chequeo"]);
    expect(Reserva.find.mock.calls[0][0]._id).toEqual({ $ne: RESERVA_ID });
    expect(doc.noches).toBe(6);
    expect(doc.hasta.toISOString()).toBe("2027-01-16T00:00:00.000Z");
    expect(doc.save).toHaveBeenCalled();
  });

  it("responde 409 si las nuevas fechas chocan con otra reserva", async () => {
    const doc = reservaDoc();
    Reserva.findById.mockImplementation(() => consulta(doc));
    Reserva.find.mockImplementation(() => consulta([reservaDoc({ _id: "otra" })]));

    const res = await request(app)
      .patch(`/api/v1/admin/reservas/${RESERVA_ID}`)
      .set("Authorization", admin)
      .send({ hasta: "2027-01-20" });

    expect(res.status).toBe(409);
    expect(doc.save).not.toHaveBeenCalled();
  });

  it("si solo cambian las notas no revisa choques", async () => {
    const doc = reservaDoc();
    Reserva.findById.mockImplementation(() => consulta(doc));

    const res = await request(app)
      .patch(`/api/v1/admin/reservas/${RESERVA_ID}`)
      .set("Authorization", admin)
      .send({ notas: "Llegan a las 22", huespedes: 2 });

    expect(res.status).toBe(200);
    expect(Reserva.find).not.toHaveBeenCalled();
    expect(Cabana.updateOne).not.toHaveBeenCalled();
    expect(doc.notas).toBe("Llegan a las 22");
    expect(doc.huespedes).toBe(2);
  });

  it("no deja editar una reserva cancelada", async () => {
    Reserva.findById.mockImplementation(() => consulta(reservaDoc({ estado: "cancelada" })));

    const res = await request(app)
      .patch(`/api/v1/admin/reservas/${RESERVA_ID}`)
      .set("Authorization", admin)
      .send({ notas: "x" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("No se puede editar una reserva cancelada");
  });

  it("responde 400 si el cuerpo viene vacío y 404 si no existe", async () => {
    const vacio = await request(app)
      .patch(`/api/v1/admin/reservas/${RESERVA_ID}`)
      .set("Authorization", admin)
      .send({});
    Reserva.findById.mockImplementation(() => consulta(null));
    const inexistente = await request(app)
      .patch(`/api/v1/admin/reservas/${RESERVA_ID}`)
      .set("Authorization", admin)
      .send({ notas: "x" });

    expect(vacio.status).toBe(400);
    expect(vacio.body.message).toBe("No mandaste nada para cambiar");
    expect(inexistente.status).toBe(404);
  });
});

describe("PATCH /admin/reservas/:id/cancelar", () => {
  it("pasa la reserva a cancelada", async () => {
    Reserva.findOneAndUpdate.mockResolvedValue(reservaDoc({ estado: "cancelada" }));
    Reserva.findById.mockImplementation(() => consulta(reservaDoc({ estado: "cancelada" })));

    const res = await request(app)
      .patch(`/api/v1/admin/reservas/${RESERVA_ID}/cancelar`)
      .set("Authorization", admin);

    expect(res.status).toBe(200);
    expect(Reserva.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: RESERVA_ID, estado: "activa" },
      { estado: "cancelada" },
      { new: true }
    );
    expect(res.body.reserva.estado).toBe("cancelada");
  });

  it("responde 400 si ya estaba cancelada y 404 si no existe", async () => {
    Reserva.findOneAndUpdate.mockResolvedValue(null);
    Reserva.exists.mockResolvedValueOnce({ _id: RESERVA_ID });
    const yaCancelada = await request(app)
      .patch(`/api/v1/admin/reservas/${RESERVA_ID}/cancelar`)
      .set("Authorization", admin);

    Reserva.exists.mockResolvedValueOnce(null);
    const inexistente = await request(app)
      .patch(`/api/v1/admin/reservas/${RESERVA_ID}/cancelar`)
      .set("Authorization", admin);

    expect(yaCancelada.status).toBe(400);
    expect(yaCancelada.body.message).toBe("La reserva ya estaba cancelada");
    expect(inexistente.status).toBe(404);
  });
});
