const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "un-secreto-de-prueba-de-al-menos-32-caracteres";

jest.mock("../src/v1/models/user.model");
const User = require("../src/v1/models/user.model");
const app = require("../src/app");

const ID = "665f1c2e8b1e4a0012345678";
const usuario = (extra = {}) => ({
  _id: ID,
  nombre: "Tío",
  email: "tio@mail.com",
  role: "admin",
  passwordHash: bcrypt.hashSync("clave-larga-123", 4),
  ...extra,
});
const tokenDe = (payload, opciones = {}) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1h", ...opciones });

describe("login", () => {
  afterEach(() => jest.resetAllMocks());

  it("con datos correctos devuelve token y usuario sin la contraseña", async () => {
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(usuario()) });

    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: " Tio@Mail.com ", password: "clave-larga-123" });

    expect(User.findOne).toHaveBeenCalledWith({ email: "tio@mail.com" });
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: ID, nombre: "Tío", email: "tio@mail.com", role: "admin" });
    expect(JSON.stringify(res.body)).not.toContain("passwordHash");
    expect(jwt.verify(res.body.token, process.env.JWT_SECRET)).toMatchObject({ id: ID, role: "admin" });
  });

  it("con contraseña mala o email inexistente responde lo mismo (401)", async () => {
    User.findOne.mockReturnValueOnce({ select: jest.fn().mockResolvedValue(usuario()) });
    const malPassword = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "tio@mail.com", password: "otra-cosa" });

    User.findOne.mockReturnValueOnce({ select: jest.fn().mockResolvedValue(null) });
    const noExiste = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "nadie@mail.com", password: "clave-larga-123" });

    expect(malPassword.status).toBe(401);
    expect(noExiste.status).toBe(401);
    expect(malPassword.body.message).toBe("Email o contraseña incorrectos");
    expect(noExiste.body).toEqual(malPassword.body);
  });

  it("responde 400 si faltan datos o el email no es válido", async () => {
    const sinPassword = await request(app).post("/api/v1/auth/login").send({ email: "tio@mail.com" });
    const emailMalo = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "no-es-un-email", password: "x" });

    expect(sinPassword.status).toBe(400);
    expect(emailMalo.status).toBe(400);
    expect(emailMalo.body.message).toBe("El email no es válido");
    expect(User.findOne).not.toHaveBeenCalled();
  });

  it("falla con 500 genérico, sin contar qué falta, si JWT_SECRET falta o es corto", async () => {
    const original = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "corto";
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(usuario()) });
    const consola = jest.spyOn(console, "error").mockImplementation(() => {});

    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "tio@mail.com", password: "clave-larga-123" });

    process.env.JWT_SECRET = original;
    consola.mockRestore();
    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Error interno del servidor");
    expect(JSON.stringify(res.body)).not.toContain("JWT_SECRET");
  });
});

describe("GET /users/me", () => {
  afterEach(() => jest.resetAllMocks());

  it("sin token responde 401", async () => {
    const res = await request(app).get("/api/v1/users/me");

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Tenés que iniciar sesión");
  });

  it("con un token falso o vencido responde 401", async () => {
    const falso = await request(app).get("/api/v1/users/me").set("Authorization", "Bearer basura");
    const vencido = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${tokenDe({ id: ID, role: "admin" }, { expiresIn: -10 })}`);
    const otroSecreto = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${jwt.sign({ id: ID, role: "admin" }, "otro-secreto-distinto-de-32-caracteres!!")}`);

    [falso, vencido, otroSecreto].forEach((res) => {
      expect(res.status).toBe(401);
      expect(res.body.message).toBe("La sesión venció. Volvé a iniciar sesión");
    });
  });

  it("con un token válido devuelve el usuario por formatUser", async () => {
    User.findById.mockResolvedValue(usuario());

    const res = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${tokenDe({ id: ID, role: "admin" })}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: ID, nombre: "Tío", email: "tio@mail.com", role: "admin" });
  });

  it("responde 403 si el rol no es admin", async () => {
    const res = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${tokenDe({ id: ID, role: "cliente" })}`);

    expect(res.status).toBe(403);
    expect(User.findById).not.toHaveBeenCalled();
  });

  it("responde 401 si el usuario ya no existe", async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${tokenDe({ id: ID, role: "admin" })}`);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("La sesión no es válida. Volvé a iniciar sesión");
  });
});
