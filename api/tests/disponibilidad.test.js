const request = require("supertest");

jest.mock("../src/v1/models/cabana.model");
jest.mock("../src/v1/models/reserva.model");
const Cabana = require("../src/v1/models/cabana.model");
const Reserva = require("../src/v1/models/reserva.model");
const solapamientoService = require("../src/v1/services/solapamiento.service");
const app = require("../src/app");

const ID = "665f1c2e8b1e4a0012345678";
const dia = (texto) => new Date(`${texto}T00:00:00.000Z`);
const url = (desde, hasta, id = ID) => `/api/v1/cabanas/${id}/disponibilidad?desde=${desde}&hasta=${hasta}`;

describe("disponibilidad", () => {
  beforeEach(() => Cabana.findOne.mockResolvedValue({ _id: ID }));
  afterEach(() => jest.resetAllMocks());

  it("devuelve los rangos ocupados sin datos de clientes", async () => {
    const sort = jest.fn().mockResolvedValue([
      { desde: dia("2027-01-10"), hasta: dia("2027-01-14"), cliente: { nombre: "Ana", telefono: "099" }, notas: "x" },
    ]);
    Reserva.find.mockReturnValue({ sort });

    const res = await request(app).get(url("2027-01-01", "2027-02-01"));

    expect(res.status).toBe(200);
    expect(res.body.ocupado).toEqual([{ desde: "2027-01-10", hasta: "2027-01-14" }]);
    expect(JSON.stringify(res.body)).not.toContain("Ana");
    expect(Cabana.findOne).toHaveBeenCalledWith({ _id: ID, activa: true });
  });

  it("solo busca reservas activas que pisen la ventana (regla de solapamiento)", async () => {
    Reserva.find.mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });

    await request(app).get(url("2027-01-01", "2027-02-01"));

    expect(Reserva.find).toHaveBeenCalledWith({
      cabana: ID,
      estado: "activa",
      desde: { $lt: dia("2027-02-01") },
      hasta: { $gt: dia("2027-01-01") },
    });
  });

  it("une los rangos que se pisan y deja separados los que solo se tocan", async () => {
    const sort = jest.fn().mockResolvedValue([
      { desde: dia("2027-01-05"), hasta: dia("2027-01-10") },
      { desde: dia("2027-01-08"), hasta: dia("2027-01-12") },
      { desde: dia("2027-01-12"), hasta: dia("2027-01-15") },
    ]);
    Reserva.find.mockReturnValue({ sort });

    const res = await request(app).get(url("2027-01-01", "2027-02-01"));

    // Una sale el 12 y la otra entra el mismo día: quedan como dos rangos
    expect(res.body.ocupado).toEqual([
      { desde: "2027-01-05", hasta: "2027-01-12" },
      { desde: "2027-01-12", hasta: "2027-01-15" },
    ]);
  });

  it("responde 400 si faltan fechas, no existen o el orden está al revés", async () => {
    const faltan = await request(app).get(`/api/v1/cabanas/${ID}/disponibilidad`);
    const falsa = await request(app).get(url("2027-02-31", "2027-03-05"));
    const alReves = await request(app).get(url("2027-02-10", "2027-02-01"));

    expect(faltan.status).toBe(400);
    expect(falsa.status).toBe(400);
    expect(alReves.status).toBe(400);
    expect(alReves.body.message).toBe("La fecha final tiene que ser posterior a la inicial");
  });

  it("responde 400 si la ventana pasa de 12 meses", async () => {
    const res = await request(app).get(url("2027-01-01", "2028-06-01"));

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Podés consultar hasta 12 meses por vez");
  });

  it("responde 404 si el id no es válido o la cabaña no existe o está inactiva", async () => {
    const malId = await request(app).get(url("2027-01-01", "2027-02-01", "no-es-un-id"));
    Cabana.findOne.mockResolvedValue(null);
    const noExiste = await request(app).get(url("2027-01-01", "2027-02-01"));

    expect(malId.status).toBe(404);
    expect(noExiste.status).toBe(404);
    expect(noExiste.body.message).toBe("Cabaña no encontrada");
  });
});

describe("solapamientoService", () => {
  afterEach(() => jest.resetAllMocks());

  it("parseFecha acepta días reales y rechaza el resto", () => {
    expect(solapamientoService.parseFecha("2027-01-10").toISOString()).toBe("2027-01-10T00:00:00.000Z");
    expect(solapamientoService.parseFecha("2028-02-29").toISOString()).toBe("2028-02-29T00:00:00.000Z");
    ["2027-02-29", "2027-13-01", "10/01/2027", "", undefined].forEach((texto) => {
      expect(() => solapamientoService.parseFecha(texto)).toThrow("La fecha tiene que ser un día real");
    });
  });

  it("contarNoches no cuenta la noche de salida", () => {
    expect(solapamientoService.contarNoches(dia("2027-01-10"), dia("2027-01-14"))).toBe(4);
  });

  it("buscarOcupadas excluye una reserva al editarla y usa la sesión de la transacción", async () => {
    const session = jest.fn();
    const consulta = Object.assign(Promise.resolve([]), { session: jest.fn() });
    const sort = jest.fn().mockReturnValue(consulta);
    Reserva.find.mockReturnValue({ sort });
    consulta.session = jest.fn().mockReturnValue(consulta);

    await solapamientoService.buscarOcupadas({
      cabanaId: ID,
      desde: dia("2027-01-10"),
      hasta: dia("2027-01-14"),
      excluirId: "r1",
      session,
    });

    expect(Reserva.find.mock.calls[0][0]._id).toEqual({ $ne: "r1" });
    expect(consulta.session).toHaveBeenCalledWith(session);
  });
});
