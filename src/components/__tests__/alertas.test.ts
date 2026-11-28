import { revisarAlertas } from "@/lib/alertas";
import * as store from "@/lib/storage";

function seedUsuarioLogueado() {
  const user = store.createUser({ name: "Ana Torres", email: "ana@example.com", password: "claveSegura123" });
  store.setSessionUserId(user.id);
  store.getAlertas(user.id).forEach((a) => store.eliminarAlerta(user.id, a.id));
  store.getNotificaciones(user.id).forEach((n) => store.eliminarNotificacion(user.id, n.id));
  return user;
}

describe("HU36 — Recibir notificación en plataforma", () => {
  it("caso exitoso: genera una notificación cuando la condición ya se cumple", async () => {
    const usuario = seedUsuarioLogueado();
    store.crearAlerta({ userId: usuario.id, zonaId: "1", indicador: "seguridad", condicion: "mayorQue", umbral: 50 });

    const resultado = await revisarAlertas(usuario.id);

    expect(resultado.disparadas).toBe(1);
    const notificaciones = store.getNotificaciones(usuario.id);
    expect(notificaciones).toHaveLength(1);
    expect(notificaciones[0].zonaId).toBe("1");
  });

  it("caso que falla: no genera notificación si la condición no se cumple", async () => {
    const usuario = seedUsuarioLogueado();
    store.crearAlerta({ userId: usuario.id, zonaId: "1", indicador: "seguridad", condicion: "mayorQue", umbral: 90 });

    const resultado = await revisarAlertas(usuario.id);

    expect(resultado.disparadas).toBe(0);
    expect(store.getNotificaciones(usuario.id)).toHaveLength(0);
  });

  it("caso que falla: una alerta pausada no se revisa", async () => {
    const usuario = seedUsuarioLogueado();
    const alerta = store.crearAlerta({
      userId: usuario.id,
      zonaId: "1",
      indicador: "seguridad",
      condicion: "mayorQue",
      umbral: 50,
    });
    store.actualizarAlerta(usuario.id, alerta.id, { activa: false });

    const resultado = await revisarAlertas(usuario.id);

    expect(resultado.disparadas).toBe(0);
    expect(store.getNotificaciones(usuario.id)).toHaveLength(0);
  });
});

describe("HU37 — Recibir notificación por correo", () => {
  it("caso exitoso: con el correo activado se simula el envío al cumplirse la alerta", async () => {
    const usuario = seedUsuarioLogueado();
    store.guardarPreferenciasNotificacion(usuario.id, { enPlataforma: true, correo: true });
    store.crearAlerta({ userId: usuario.id, zonaId: "1", indicador: "seguridad", condicion: "mayorQue", umbral: 50 });

    await revisarAlertas(usuario.id);

    const correos = store.getCorreosSimulados(usuario.id);
    expect(correos).toHaveLength(1);
    expect(correos[0].asunto).toContain("Chapinero");
  });

  it("caso que falla: con el correo desactivado no se simula ningún envío", async () => {
    const usuario = seedUsuarioLogueado();
    store.guardarPreferenciasNotificacion(usuario.id, { enPlataforma: true, correo: false });
    store.crearAlerta({ userId: usuario.id, zonaId: "1", indicador: "seguridad", condicion: "mayorQue", umbral: 50 });

    await revisarAlertas(usuario.id);

    expect(store.getCorreosSimulados(usuario.id)).toHaveLength(0);
  });
});

describe("HU38 — Configurar preferencias de notificación", () => {
  it("caso exitoso: por defecto llegan avisos en plataforma y por correo", () => {
    const usuario = seedUsuarioLogueado();
    expect(store.getPreferenciasNotificacion(usuario.id)).toEqual({ enPlataforma: true, correo: true });
  });

  it("caso exitoso: desactivar la plataforma respeta el correo y viceversa", async () => {
    const usuario = seedUsuarioLogueado();
    store.guardarPreferenciasNotificacion(usuario.id, { enPlataforma: false, correo: true });
    store.crearAlerta({ userId: usuario.id, zonaId: "1", indicador: "seguridad", condicion: "mayorQue", umbral: 50 });

    await revisarAlertas(usuario.id);

    expect(store.getNotificaciones(usuario.id)).toHaveLength(0);
    expect(store.getCorreosSimulados(usuario.id)).toHaveLength(1);
  });

  it("caso que falla: con ambos canales apagados la alerta se revisa pero no avisa por ningún medio", async () => {
    const usuario = seedUsuarioLogueado();
    store.guardarPreferenciasNotificacion(usuario.id, { enPlataforma: false, correo: false });
    store.crearAlerta({ userId: usuario.id, zonaId: "1", indicador: "seguridad", condicion: "mayorQue", umbral: 50 });

    const resultado = await revisarAlertas(usuario.id);

    expect(resultado.disparadas).toBe(1); // la condición sí se cumplió...
    expect(store.getNotificaciones(usuario.id)).toHaveLength(0); // ...pero no avisó por ningún canal
    expect(store.getCorreosSimulados(usuario.id)).toHaveLength(0);
  });
});