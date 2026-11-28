import { render, screen } from "@/test-utils/render";
import NotificacionesLista from "../NotificacionesLista";
import * as store from "@/lib/storage";

function seedUsuarioLogueado() {
  const user = store.createUser({ name: "Ana Torres", email: "ana@example.com", password: "claveSegura123" });
  store.setSessionUserId(user.id);
  return user;
}

describe("HU37 — Recibir notificación por correo", () => {
  it("caso exitoso: muestra los correos simulados que el usuario recibió", async () => {
    const usuario = seedUsuarioLogueado();
    store.registrarCorreoSimulado({
      userId: usuario.id,
      asunto: "Convive: Chapinero cumplió una de tus alertas",
      cuerpo: "El indicador seguridad de Chapinero ahora está por encima de 50.",
    });
    render(<NotificacionesLista />);

    const correos = await screen.findAllByTestId("item-correo-simulado");
    expect(correos).toHaveLength(1);
    expect(correos[0]).toHaveTextContent("Chapinero cumplió una de tus alertas");
  });
});
