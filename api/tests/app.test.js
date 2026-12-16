const request = require("supertest");
const app = require("../src/app");

describe("esqueleto de la API", () => {
  it("GET /api/v1/health responde ok", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "ok" });
  });

  it("una ruta inexistente responde 404 con message", async () => {
    const res = await request(app).get("/api/v1/nada");
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Ruta no encontrada");
  });
});
