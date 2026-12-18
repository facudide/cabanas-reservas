const request = require("supertest");

jest.mock("../src/v1/models/lugar.model");
jest.mock("../src/v1/models/cabana.model");
const Lugar = require("../src/v1/models/lugar.model");
const Cabana = require("../src/v1/models/cabana.model");
const app = require("../src/app");

describe("lugares públicos", () => {
  afterEach(() => jest.resetAllMocks());

  it("GET /lugares lista los activos ordenados por orden y nombre", async () => {
    const sort = jest.fn().mockResolvedValue([{ nombre: "Rancho del río" }, { nombre: "Chacra" }]);
    Lugar.find.mockReturnValue({ sort });

    const res = await request(app).get("/api/v1/lugares");

    expect(Lugar.find).toHaveBeenCalledWith({ activo: true });
    expect(sort).toHaveBeenCalledWith({ orden: 1, nombre: 1 });
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(2);
  });

  it("GET /lugares/:slug devuelve el lugar con sus cabañas activas", async () => {
    Lugar.findOne.mockResolvedValue({ _id: "abc", slug: "chacra", nombre: "Chacra" });
    const populate = jest.fn().mockResolvedValue([{ nombre: "La Casona" }]);
    const sort = jest.fn().mockReturnValue({ populate });
    Cabana.find.mockReturnValue({ sort });

    const res = await request(app).get("/api/v1/lugares/Chacra");

    expect(Lugar.findOne).toHaveBeenCalledWith({ slug: "chacra", activo: true });
    expect(Cabana.find).toHaveBeenCalledWith({ lugar: "abc", activa: true });
    expect(res.status).toBe(200);
    expect(res.body.lugar.nombre).toBe("Chacra");
    expect(res.body.cabanas).toEqual([{ nombre: "La Casona" }]);
  });

  it("GET /lugares/:slug responde 404 si no existe o está inactivo", async () => {
    Lugar.findOne.mockResolvedValue(null);

    const res = await request(app).get("/api/v1/lugares/nada");

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Lugar no encontrado");
    expect(Cabana.find).not.toHaveBeenCalled();
  });
});
