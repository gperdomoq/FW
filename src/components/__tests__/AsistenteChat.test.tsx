import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@/test-utils/render";
import AsistenteChat from "../AsistenteChat";
import * as store from "@/lib/storage";

function seedUsuarioLogueado() {
  const user = store.createUser({
    name: "Ana Torres",
    email: "ana@example.com",
    password: "claveSegura123",
  });
  store.setSessionUserId(user.id);
  return user;
}

async function enviarMensaje(user: ReturnType<typeof userEvent.setup>, texto: string) {
  
  
  const input = await screen.findByTestId("input-asistente");
  await user.type(input, texto);
  await user.click(screen.getByTestId("btn-enviar-mensaje"));
 
  await waitFor(
    () => expect(screen.queryByTestId("asistente-cargando")).not.toBeInTheDocument(),
    { timeout: 3000 },
  );
}

describe("HU13 — Consultar zona mediante lenguaje natural", () => {
  it("caso exitoso: una consulta específica devuelve recomendaciones", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<AsistenteChat />);

    await enviarMensaje(user, "busco algo tranquilo cerca de la universidad");

    expect(
      await screen.findByText(/coincidencia/, undefined, { timeout: 2000 }),
    ).toBeInTheDocument();
  }, 10000);

  it("caso exitoso: muestra un indicador de carga mientras el asistente responde", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<AsistenteChat />);

    const input = await screen.findByTestId("input-asistente");
    await user.type(input, "busco algo tranquilo cerca de la universidad");
    await user.click(screen.getByTestId("btn-enviar-mensaje"));

    expect(screen.getByTestId("asistente-cargando")).toBeInTheDocument();
    expect(screen.getByTestId("btn-enviar-mensaje")).toBeDisabled();

    await screen.findByText(/coincidencia/, undefined, { timeout: 2000 });
  }, 10000);

  it("caso que falla: una consulta demasiado corta pide aclaración en vez de resultados", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<AsistenteChat />);

    await enviarMensaje(user, "zona linda");

    expect(
      await screen.findByText("Cuéntame un poco más: ¿qué tan importante es el precio, el transporte o la tranquilidad de la zona?", undefined, {
        timeout: 2000,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/coincidencia/)).not.toBeInTheDocument();
  }, 10000);
});

describe("HU14 — Refinar resultados con el asistente", () => {
  it("caso exitoso: un segundo mensaje se agrega a la conversación activa", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<AsistenteChat />);

    await enviarMensaje(user, "busco algo tranquilo y economico");
    await screen.findByText(/coincidencia/, undefined, { timeout: 2000 });

    await enviarMensaje(user, "mejor algo mas cerca del transporte");

    expect(await screen.findByText("mejor algo mas cerca del transporte")).toBeInTheDocument();
  }, 10000);

  it("caso que falla: no se puede enviar un mensaje vacío", async () => {
    seedUsuarioLogueado();
    render(<AsistenteChat />);

    expect(await screen.findByTestId("btn-enviar-mensaje")).toBeDisabled();
  });

  it("caso exitoso: el segundo mensaje queda guardado en el storage de la conversación", async () => {
    const usuario = seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<AsistenteChat />);

    await enviarMensaje(user, "busco algo tranquilo y economico");
    await screen.findByText(/coincidencia/, undefined, { timeout: 2000 });
    await enviarMensaje(user, "mejor algo mas cerca del transporte");
    await screen.findByText("mejor algo mas cerca del transporte");

    const conversaciones = store.getConversations(usuario.id);
    const textos = conversaciones[0].messages.map((m) => m.text);
    expect(textos).toContain("mejor algo mas cerca del transporte");
  }, 10000);
});

describe("HU15 — Consultar historial de conversaciones con el asistente", () => {
  it("caso exitoso: una conversación anterior aparece en la barra lateral", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<AsistenteChat />);

    await enviarMensaje(user, "busco algo tranquilo y economico");
    await screen.findByText(/coincidencia/, undefined, { timeout: 2000 });

    await user.click(screen.getByTestId("btn-nueva-conversacion"));

    expect(screen.getAllByTestId("item-conversacion")).toHaveLength(2);
  }, 10000);

  it("caso que falla: sin conversaciones previas se muestra el mensaje de vacío", async () => {
    seedUsuarioLogueado();
    render(<AsistenteChat />);

    expect(await screen.findByTestId("asistente-sin-conversaciones")).toHaveTextContent(
      "Aún no has hablado con el asistente.",
    );
    expect(screen.queryByTestId("item-conversacion")).not.toBeInTheDocument();
  });

  it("caso exitoso: seleccionar una conversación anterior la marca como activa", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<AsistenteChat />);

    await enviarMensaje(user, "busco algo tranquilo y economico");
    await screen.findByText(/coincidencia/, undefined, { timeout: 2000 });
    await user.click(screen.getByTestId("btn-nueva-conversacion"));

    const conversaciones = screen.getAllByTestId("item-conversacion");
    // La más reciente (la nueva, vacía) queda activa; seleccionamos la anterior.
    await user.click(conversaciones[1]);

    expect(conversaciones[1]).toHaveAttribute("aria-current", "true");
  }, 10000);
});