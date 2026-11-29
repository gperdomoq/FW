import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@/test-utils/render";
import { estadoApiMock, sembrarNotificacion } from "@/test-utils/api-mock";
import NotificacionesLista from "../NotificacionesLista";
import * as store from "@/lib/storage";

function seedUsuarioLogueado() {
  const user = store.createUser({ name: "Ana Torres", email: "ana@example.com", password: "claveSegura123" });
  store.setSessionUserId(user.id);
  return user;
}

describe("HU36 — Recibir notificación en plataforma", () => {
  it("caso exitoso: muestra las notificaciones de la plataforma con su mensaje", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarNotificacion(usuario.id);
    render(<NotificacionesLista />);

    const items = await screen.findAllByTestId("item-notificacion-lista");
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent("Chapinero: seguridad está por encima de 50 (ahora 60).");
  });

  it("caso exitoso: marcar una notificación como leída la guarda en el back", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarNotificacion(usuario.id);
    const user = userEvent.setup();
    render(<NotificacionesLista />);

    await user.click(await screen.findByTestId("btn-marcar-leida"));

    await waitFor(() => expect(screen.queryByTestId("btn-marcar-leida")).not.toBeInTheDocument());
    expect(estadoApiMock.notificacionesDe(usuario.id)[0].leida).toBe(true);
  });

  it("caso exitoso: marcar todas como leídas", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarNotificacion(usuario.id);
    sembrarNotificacion(usuario.id);
    const user = userEvent.setup();
    render(<NotificacionesLista />);

    await user.click(await screen.findByTestId("btn-marcar-todas-leidas"));

    await waitFor(() => expect(screen.queryByTestId("btn-marcar-todas-leidas")).not.toBeInTheDocument());
    expect(estadoApiMock.notificacionesDe(usuario.id).every((n) => n.leida)).toBe(true);
  });

  it("caso exitoso: eliminar una notificación la borra del back", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarNotificacion(usuario.id);
    const user = userEvent.setup();
    render(<NotificacionesLista />);

    await user.click(await screen.findByTestId("btn-eliminar-notificacion"));

    expect(await screen.findByTestId("notificaciones-vacio")).toBeInTheDocument();
    expect(estadoApiMock.notificacionesDe(usuario.id)).toHaveLength(0);
  });

  it("caso exitoso: el filtro 'Sin leer' oculta las ya leídas", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarNotificacion(usuario.id, { leida: true });
    const user = userEvent.setup();
    render(<NotificacionesLista />);

    await screen.findAllByTestId("item-notificacion-lista");
    await user.click(screen.getByTestId("filtro-no-leidas"));

    expect(screen.getByTestId("notificaciones-filtro-vacio")).toBeInTheDocument();
  });

  it("caso que falla: sin sesión iniciada pide iniciar sesión", async () => {
    render(<NotificacionesLista />);

    expect(await screen.findByText("Inicia sesión para ver tus notificaciones.")).toBeInTheDocument();
    expect(screen.queryByTestId("item-notificacion-lista")).not.toBeInTheDocument();
  });

  it("caso que falla: no muestra las notificaciones de otra persona", async () => {
    seedUsuarioLogueado();
    sembrarNotificacion("otra-persona");
    render(<NotificacionesLista />);

    expect(await screen.findByTestId("notificaciones-vacio")).toBeInTheDocument();
  });
});

describe("HU37 — Recibir notificación por correo", () => {
  it("caso exitoso: muestra los correos simulados que el usuario recibió", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarNotificacion(usuario.id, { canal: "correo" });
    render(<NotificacionesLista />);

    const correos = await screen.findAllByTestId("item-correo-simulado");
    expect(correos).toHaveLength(1);
    expect(correos[0]).toHaveTextContent("Chapinero cumplió una de tus alertas");
  });

  it("caso exitoso: los correos no se mezclan con las notificaciones de la plataforma", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarNotificacion(usuario.id, { canal: "correo" });
    render(<NotificacionesLista />);

    await screen.findAllByTestId("item-correo-simulado");
    expect(screen.queryByTestId("item-notificacion-lista")).not.toBeInTheDocument();
  });

  it("caso que falla: sin correos todavía muestra el estado vacío", async () => {
    seedUsuarioLogueado();
    render(<NotificacionesLista />);

    expect(await screen.findByTestId("correos-vacio")).toBeInTheDocument();
  });
});

describe("HU38 — Configurar preferencias de notificación", () => {
  it("caso exitoso: apagar el correo se guarda en el back", async () => {
    const usuario = seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<NotificacionesLista />);

    await user.click(await screen.findByTestId("pref-notif-correo"));

    expect(screen.getByTestId("pref-notif-correo")).not.toBeChecked();
    expect(screen.getByTestId("pref-notif-plataforma")).toBeChecked();
    expect(estadoApiMock.preferenciasNotifDe(usuario.id)).toMatchObject({ correo: false, enPlataforma: true });
  });

  it("caso exitoso: muestra las preferencias que ya estaban guardadas", async () => {
    const usuario = seedUsuarioLogueado();
    const user = userEvent.setup();
    const primera = render(<NotificacionesLista />);
    await user.click(await screen.findByTestId("pref-notif-plataforma"));
    primera.unmount();

    render(<NotificacionesLista />);

    await waitFor(() => expect(screen.getByTestId("pref-notif-plataforma")).not.toBeChecked());
    expect(estadoApiMock.preferenciasNotifDe(usuario.id)?.enPlataforma).toBe(false);
  });
});
