import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@/test-utils/render";
import { responderComoElBack } from "@/test-utils/api-mock";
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

// Hace que el back falle SOLO en esa ruta y método; lo demás lo atiende la API falsa
function fallarAsistente(metodo: string, fragmento: string) {
  global.fetch = jest.fn(async (entrada: RequestInfo | URL, init?: RequestInit) =>
    String(entrada).includes(fragmento) && (init?.method ?? "GET") === metodo
      ? ({ ok: false, status: 500, json: async () => ({ message: "Error" }) } as Response)
      : responderComoElBack(entrada, init),
  ) as jest.Mock;
}

async function escribirYEnviar(user: ReturnType<typeof userEvent.setup>, texto: string) {
  const input = await screen.findByTestId("input-asistente");
  await user.type(input, texto);
  await user.click(screen.getByTestId("btn-enviar-mensaje"));
}

async function enviarMensaje(user: ReturnType<typeof userEvent.setup>, texto: string) {
  await escribirYEnviar(user, texto);
  await waitFor(() =>
    expect(screen.queryByTestId("asistente-cargando")).not.toBeInTheDocument(),
  );
}

describe("Asistente contra el back", () => {
  const fetchOriginal = global.fetch;
  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  describe("HU13 — Consultar zona mediante lenguaje natural", () => {
    it("caso exitoso: una consulta específica devuelve recomendaciones", async () => {
      seedUsuarioLogueado();
      const user = userEvent.setup();
      render(<AsistenteChat />);

      await enviarMensaje(user, "busco algo tranquilo cerca de la universidad");

      expect(await screen.findByText(/coincidencia/)).toBeInTheDocument();
    });

    it("caso exitoso: muestra un indicador de carga mientras el asistente responde", async () => {
      seedUsuarioLogueado();
      // la respuesta del mensaje espera hasta que la prueba la libere
      let liberar: () => void = () => {};
      global.fetch = jest.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
        if (String(entrada).includes("/mensajes")) {
          await new Promise<void>((resolve) => {
            liberar = resolve;
          });
        }
        return responderComoElBack(entrada, init);
      }) as jest.Mock;
      const user = userEvent.setup();
      render(<AsistenteChat />);

      await escribirYEnviar(user, "busco algo tranquilo cerca de la universidad");

      expect(await screen.findByTestId("asistente-cargando")).toBeInTheDocument();
      expect(screen.getByTestId("btn-enviar-mensaje")).toBeDisabled();

      liberar();
      expect(await screen.findByText(/coincidencia/)).toBeInTheDocument();
    });

    it("caso que falla: una consulta demasiado corta pide aclaración en vez de resultados", async () => {
      seedUsuarioLogueado();
      const user = userEvent.setup();
      render(<AsistenteChat />);

      await enviarMensaje(user, "zona linda");

      expect(
        await screen.findByText(
          "Cuéntame un poco más: ¿qué tan importante es el precio, el transporte o la tranquilidad de la zona?",
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText(/coincidencia/)).not.toBeInTheDocument();
    });

    it("caso que falla: si el back no responde al enviar, avisa del error y devuelve el texto al campo", async () => {
      seedUsuarioLogueado();
      fallarAsistente("POST", "/mensajes");
      const user = userEvent.setup();
      render(<AsistenteChat />);

      await escribirYEnviar(user, "busco algo tranquilo y economico");

      expect(await screen.findByTestId("error-asistente")).toBeInTheDocument();
      expect(screen.getByTestId("input-asistente")).toHaveValue("busco algo tranquilo y economico");
      // el mensaje provisional se quita
      expect(screen.queryByText(/coincidencia/)).not.toBeInTheDocument();
      expect(screen.getByTestId("chat-mensajes")).not.toHaveTextContent("busco algo tranquilo y economico");
    });
  });

  describe("HU14 — Refinar resultados con el asistente", () => {
    it("caso exitoso: un segundo mensaje se agrega a la conversación activa", async () => {
      seedUsuarioLogueado();
      const user = userEvent.setup();
      render(<AsistenteChat />);

      await enviarMensaje(user, "busco algo tranquilo y economico");
      await screen.findByText(/coincidencia/);

      await enviarMensaje(user, "mejor algo mas cerca del transporte");

      expect(await screen.findByText("mejor algo mas cerca del transporte")).toBeInTheDocument();
      expect(screen.getAllByTestId("item-conversacion")).toHaveLength(1);
    });

    it("caso que falla: no se puede enviar un mensaje vacío", async () => {
      seedUsuarioLogueado();
      render(<AsistenteChat />);

      expect(await screen.findByTestId("btn-enviar-mensaje")).toBeDisabled();
    });

    it("caso exitoso: el segundo mensaje queda guardado en la conversación", async () => {
      const usuario = seedUsuarioLogueado();
      const user = userEvent.setup();
      render(<AsistenteChat />);

      await enviarMensaje(user, "busco algo tranquilo y economico");
      await screen.findByText(/coincidencia/);
      await enviarMensaje(user, "mejor algo mas cerca del transporte");
      await screen.findByText("mejor algo mas cerca del transporte");

      const textos = store.getConversations(usuario.id)[0].messages.map((m) => m.text);
      expect(textos).toContain("mejor algo mas cerca del transporte");
    });
  });

  describe("HU15 — Consultar historial de conversaciones con el asistente", () => {
    it("caso exitoso: una conversación anterior aparece en la barra lateral", async () => {
      seedUsuarioLogueado();
      const user = userEvent.setup();
      render(<AsistenteChat />);

      await enviarMensaje(user, "busco algo tranquilo y economico");
      await screen.findByText(/coincidencia/);

      await user.click(screen.getByTestId("btn-nueva-conversacion"));

      expect(await screen.findAllByTestId("item-conversacion")).toHaveLength(2);
    });

    it("caso exitoso: al abrir la pantalla carga las conversaciones guardadas en el back", async () => {
      const usuario = seedUsuarioLogueado();
      const conv = store.createConversation(usuario.id);
      store.appendMessage(usuario.id, conv.id, { role: "user", text: "busco algo tranquilo" });
      store.appendMessage(usuario.id, conv.id, { role: "assistant", text: "Te recomiendo Chapinero" });
      render(<AsistenteChat />);

      expect(await screen.findAllByTestId("item-conversacion")).toHaveLength(1);
      expect(await screen.findByText("Te recomiendo Chapinero")).toBeInTheDocument();
    });

    it("caso que falla: sin conversaciones previas se muestra el mensaje de vacío", async () => {
      seedUsuarioLogueado();
      render(<AsistenteChat />);

      expect(await screen.findByTestId("asistente-sin-conversaciones")).toHaveTextContent(
        "Aún no has hablado con el asistente.",
      );
      expect(screen.queryByTestId("item-conversacion")).not.toBeInTheDocument();
    });

    it("caso que falla: si el back no responde al cargar, avisa del error y no dice 'sin conversaciones'", async () => {
      seedUsuarioLogueado();
      fallarAsistente("GET", "/asistente/conversaciones");
      render(<AsistenteChat />);

      expect(await screen.findByTestId("error-asistente")).toBeInTheDocument();
      expect(screen.queryByTestId("asistente-sin-conversaciones")).toBeInTheDocument();
    });

    it("caso exitoso: seleccionar una conversación anterior la marca como activa", async () => {
      seedUsuarioLogueado();
      const user = userEvent.setup();
      render(<AsistenteChat />);

      await enviarMensaje(user, "busco algo tranquilo y economico");
      await screen.findByText(/coincidencia/);
      await user.click(screen.getByTestId("btn-nueva-conversacion"));

      await screen.findAllByTestId("item-conversacion");
      await waitFor(() => expect(screen.getAllByTestId("item-conversacion")).toHaveLength(2));
      const conversaciones = screen.getAllByTestId("item-conversacion");
      await user.click(conversaciones[1]);

      expect(screen.getAllByTestId("item-conversacion")[1]).toHaveAttribute("aria-current", "true");
    });
  });
});