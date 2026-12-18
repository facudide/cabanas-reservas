const request = require("supertest");

// Se mockea el modelo: estos tests no necesitan una base de datos
jest.mock("../src/v1/models/cabana.model");
const Cabana = require("../src/v1/models/cabana.model");
const app = require("../src/app");

describe("cabañas públicas", () => {
  afterEach(() => jest.resetAllMocks());

  it("GET /cabanas lista solo las activas, ordenadas por nombre y con su lugar", async () => {
    const populate = jest.fn().mockResolvedValue([{ nombre: "A" }, { nombre: "B" }]);
    const sort = jest.fn().mockReturnValue({ populate });
    Cabana.find.mockReturnValue({ sort });

    const res = await request(app).get("/api/v1/cabanas");

    expect(Cabana.find).toHaveBeenCalledWith({ activa: true });
    expect(sort).toHaveBeenCalledWith({ nombre: 1 });
    expect(populate).toHaveBeenCalledWith("lugar", "slug nombre");
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(2);
  });

  it("GET /cabanas/:slug devuelve la cabaña", async () => {
    const populate = jest.fn().mockResolvedValue({ slug: "rancho", nombre: "Rancho" });
    Cabana.findOne.mockReturnValue({ populate });

    const res = await request(app).get("/api/v1/cabanas/Rancho");

    expect(Cabana.findOne).toHaveBeenCalledWith({ slug: "rancho", activa: true });
    expect(res.status).toBe(200);
    expect(res.body.cabana.nombre).toBe("Rancho");
  });

  it("GET /cabanas/:slug responde 404 si no existe o está inactiva", async () => {
    Cabana.findOne.mockReturnValue({ populate: jest.fn().mockResolvedValue(null) });

    const res = await request(app).get("/api/v1/cabanas/no-existe");

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Cabaña no encontrada");
  });
});

describe("formato del modelo", () => {
  const real = jest.requireActual("../src/v1/models/cabana.model");

  it("toJSON usa id, oculta campos internos y no tiene precio", () => {
    const { Types } = require("mongoose");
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
    expect(json.precioNoche).toBeUndefined();
    expect(json.fotos[0].publicId).toBeUndefined();
    expect(Types.ObjectId.isValid(json.fotos[0].id)).toBe(true);
  });

  it("toJSON deja del lugar solo id, slug y nombre", () => {
    const Lugar = jest.requireActual("../src/v1/models/lugar.model");
    const lugar = new Lugar({ slug: "chacra", nombre: "Chacra", descripcion: "largo", ubicacion: "x" });
    const doc = new real({ slug: "x", nombre: "X", capacidad: 2, lugar });

    const json = doc.toJSON();

    expect(json.lugar).toEqual({ id: lugar._id.toString(), slug: "chacra", nombre: "Chacra" });
  });
});
