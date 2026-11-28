import { ApiError, guardarToken, leerToken, pedir } from "./api";

function ultimaLlamada() {
  const llamadas = (global.fetch as jest.Mock).mock.calls;
  return llamadas[llamadas.length - 1] as [string, RequestInit];
}

describe("cliente del back (pedir)", () => {
  it("caso exitoso: manda el token guardado como Bearer", async () => {
    guardarToken("abc123");
    await pedir("/zonas");

    const [, init] = ultimaLlamada();
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer abc123");
  });

  it("caso exitoso: sin token no manda Authorization (rutas públicas)", async () => {
    guardarToken(null);
    await pedir("/zonas");

    const [, init] = ultimaLlamada();
    expect(new Headers(init.headers).has("Authorization")).toBe(false);
  });

  it("caso exitoso: si manda cuerpo lo declara como JSON", async () => {
    await pedir("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "nadie@example.com", password: "x" }),
    }).catch(() => undefined);

    const [, init] = ultimaLlamada();
    expect(new Headers(init.headers).get("Content-Type")).toBe("application/json");
  });

  it("caso que falla: un error del back sale como ApiError con su status y mensaje", async () => {
    await expect(pedir("/zonas/999")).rejects.toMatchObject({
      status: 404,
      message: "La zona con id 999 no existe",
    });
    await expect(pedir("/zonas/999")).rejects.toBeInstanceOf(ApiError);
  });

  it("caso exitoso: un 204 (borrar) devuelve undefined sin leer el cuerpo", async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({ ok: true, status: 204 });
    await expect(pedir("/historial/1", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("guardarToken(null) borra el token", () => {
    guardarToken("abc123");
    expect(leerToken()).toBe("abc123");
    guardarToken(null);
    expect(leerToken()).toBeNull();
  });
});