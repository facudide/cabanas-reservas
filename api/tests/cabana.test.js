const request = require("supertest");

// Se mockea el modelo: estos tests no necesitan una base de datos
jest.mock("../src/v1/models/cabana.model");
const Cabana = require("../src/v1/models/cabana.model");
const app = require("../src/app");

describe("cabañas públicas", () => {
  afterEach(() => jest.resetAllMocks());

  it("GET /cabanas lista solo las activas, ordenadas por nombre", async () => {
    const sort = jest.fn().mockResolvedValue([{ nombre: "A" }, { nombre: "B" }]);
    Cabana.find.mockReturnValue({ sort });

    const res = await request(app).get("/api/v1/cabanas");

    expect(Cabana.find).toHaveBeenCalledWith({ activa: true });
    expect(sort).toHaveBeenCalledWith({ nombre: 1 });
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(2);
  });

  it("GET /cabanas/:slug devuelve la cabaña", async () => {
    Cabana.findOne.mockResolvedValue({ slug: "rancho", nombre: "Rancho" });

    const res = await request(app).get("/api/v1/cabanas/Rancho");

    expect(Cabana.findOne).toHaveBeenCalledWith({ slug: "rancho", activa: true });
    expect(res.status).toBe(200);
    expect(res.body.cabana.nombre).toBe("Rancho");
  });

  it("GET /cabanas/:slug responde 404 si no existe o está inactiva", async () => {
    Cabana.findOne.mockResolvedValue(null);

    const res = await request(app).get("/api/v1/cabanas/no-existe");

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Cabaña no encontrada");
  });
});

describe("formato del modelo", () => {
  it("toJSON usa id y oculta campos internos", () => {
    const { Types } = require("mongoose");
    const real = jest.requireActual("../src/v1/models/cabana.model");
    const doc = new real({
      slug: "x",
      nombre: "X",
      capacidad: 2,
      precioNoche: 100,
      fotos: [{ url: "https://img/1.jpg", publicId: "secreto" }],
    });

    const json = doc.toJSON();

    expect(json.id).toBe(doc._id.toString());
    expect(json._id).toBeUndefined();
    expect(json.reservasVersion).toBeUndefined();
    expect(json.fotos[0].publicId).toBeUndefined();
    expect(Types.ObjectId.isValid(json.fotos[0].id)).toBe(true);
  });
});
