const deployService = require("../src/v1/services/deploy.service");

describe("deploy hook de Vercel", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    process.env.VERCEL_DEPLOY_HOOK_URL = "https://api.vercel.com/v1/integrations/deploy/prj_x/hook";
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    delete process.env.VERCEL_DEPLOY_HOOK_URL;
    delete global.fetch;
  });

  it("junta varias ediciones seguidas en un solo aviso", async () => {
    deployService.avisarCambio();
    deployService.avisarCambio();
    deployService.avisarCambio();
    expect(global.fetch).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(60 * 1000);

    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledWith(process.env.VERCEL_DEPLOY_HOOK_URL, { method: "POST" });
  });

  it("sin la variable no hace nada", async () => {
    delete process.env.VERCEL_DEPLOY_HOOK_URL;

    deployService.avisarCambio();
    await jest.advanceTimersByTimeAsync(120 * 1000);

    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("si Vercel falla o no responde, no tira error: queda en el log", async () => {
    const consola = jest.spyOn(console, "error").mockImplementation(() => {});
    global.fetch.mockRejectedValueOnce(new Error("sin conexión"));
    deployService.avisarCambio();
    await jest.advanceTimersByTimeAsync(60 * 1000);

    global.fetch.mockResolvedValueOnce({ ok: false, status: 500 });
    deployService.avisarCambio();
    await jest.advanceTimersByTimeAsync(60 * 1000);

    expect(consola).toHaveBeenCalledTimes(2);
    consola.mockRestore();
  });
});
