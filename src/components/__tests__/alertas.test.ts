import { actualizarAlerta, crearAlerta, eliminarAlerta, getAlerta, getAlertas } from "@/services/alertas";
import {
  getNotificaciones,
  getPreferenciasNotificacion,
  guardarPreferenciasNotificacion,
  marcarNotificacionLeida,
  marcarTodasLasNotificacionesLeidas,
} from "@/services/notificaciones";
import { estadoApiMock, sembrarAlerta, sembrarNotificacion } from "@/test-utils/api-mock";
import * as store from "@/lib/storage";

// Estas pruebas revisan rutas, cuerpos y formato de las respuestas con el back.

function seedUsuarioLogueado() {
  const user = store.createUser({ name: "Ana Torres", email: "ana@example.com", password: "claveSegura123" });
  store.setSessionUserId(user.id);
  return user;
}

describe("HU32 a HU35 — Servicio de alertas", () => {
  it("caso exitoso: crea una alerta mandando la zona como número y la devuelve con ids de texto", async () => {
    const usuario = seedUsuarioLogueado();

    const alerta = await crearAlerta({ zonaId: "1", indicador: "seguridad", condicion: "mayorQue", umbral: 50 });

    expect(alerta).toMatchObject({ zonaId: "1", indicador: "seguridad", umbral: 50, activa: true });
    expect(typeof alerta.id).toBe("string");
    expect(estadoApiMock.alertasDe(usuario.id)[0].zonaId).toBe(1);
  });

  it("caso que falla: el back rechaza un umbral fuera de 0 a 100", async () => {
    seedUsuarioLogueado();

    await expect(
      crearAlerta({ zonaId: "1", indicador: "seguridad", condicion: "mayorQue", umbral: 900000 }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("caso que falla: el back rechaza una zona que no existe", async () => {
    seedUsuarioLogueado();

    await expect(
      crearAlerta({ zonaId: "999", indicador: "seguridad", condicion: "mayorQue", umbral: 50 }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("caso exitoso: lista solo las alertas de la persona", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarAlerta(usuario.id);
    sembrarAlerta("otra-persona");

    expect(await getAlertas()).toHaveLength(1);
  });

  it("caso exitoso: getAlerta devuelve null si no existe o es de otra persona", async () => {
    const usuario = seedUsuarioLogueado();
    const propia = sembrarAlerta(usuario.id);
    const ajena = sembrarAlerta("otra-persona");

    expect(await getAlerta(String(propia.id))).not.toBeNull();
    expect(await getAlerta(String(ajena.id))).toBeNull();
    expect(await getAlerta("no-es-un-numero")).toBeNull();
  });

  it("caso exitoso: actualiza y elimina una alerta", async () => {
    const usuario = seedUsuarioLogueado();
    const alerta = sembrarAlerta(usuario.id);

    const actualizada = await actualizarAlerta(String(alerta.id), { umbral: 80, activa: false });
    expect(actualizada).toMatchObject({ umbral: 80, activa: false });

    await eliminarAlerta(String(alerta.id));
    expect(estadoApiMock.alertasDe(usuario.id)).toHaveLength(0);
  });

  it("caso que falla: sin sesión iniciada el back responde 401", async () => {
    // hay token, pero la sesión del back falso no existe
    await expect(getAlertas()).rejects.toMatchObject({ status: 401 });
  });
});

describe("HU36 y HU37 — Servicio de notificaciones", () => {
  it("caso exitoso: separa las notificaciones de la plataforma de las del correo", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarNotificacion(usuario.id, { canal: "plataforma" });
    sembrarNotificacion(usuario.id, { canal: "correo" });

    expect(await getNotificaciones("plataforma")).toHaveLength(1);
    expect(await getNotificaciones("correo")).toHaveLength(1);
    expect(await getNotificaciones()).toHaveLength(2);
  });

  it("caso exitoso: devuelve la zona como texto y la deja sin definir si la notificación no la trae", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarNotificacion(usuario.id, { zonaId: 3 });
    sembrarNotificacion(usuario.id, { zonaId: null });

    const [sinZona, conZona] = await getNotificaciones();

    expect(conZona.zonaId).toBe("3");
    expect(sinZona.zonaId).toBeUndefined();
  });

  it("caso exitoso: marca una y luego todas como leídas", async () => {
    const usuario = seedUsuarioLogueado();
    const primera = sembrarNotificacion(usuario.id);
    sembrarNotificacion(usuario.id);

    await marcarNotificacionLeida(String(primera.id));
    expect(estadoApiMock.notificacionesDe(usuario.id).filter((n) => n.leida)).toHaveLength(1);

    await marcarTodasLasNotificacionesLeidas();
    expect(estadoApiMock.notificacionesDe(usuario.id).every((n) => n.leida)).toBe(true);
  });

  it("caso que falla: no se puede marcar la notificación de otra persona", async () => {
    seedUsuarioLogueado();
    const ajena = sembrarNotificacion("otra-persona");

    await expect(marcarNotificacionLeida(String(ajena.id))).rejects.toMatchObject({ status: 404 });
  });
});

describe("HU38 — Configurar preferencias de notificación", () => {
  it("caso exitoso: por defecto llegan avisos en plataforma y por correo", async () => {
    seedUsuarioLogueado();
    expect(await getPreferenciasNotificacion()).toEqual({ enPlataforma: true, correo: true });
  });

  it("caso exitoso: desactivar un canal se guarda en el back", async () => {
    const usuario = seedUsuarioLogueado();

    const guardadas = await guardarPreferenciasNotificacion({ enPlataforma: false, correo: true });

    expect(guardadas).toEqual({ enPlataforma: false, correo: true });
    expect(estadoApiMock.preferenciasNotifDe(usuario.id)).toMatchObject({ enPlataforma: false, correo: true });
  });
});
