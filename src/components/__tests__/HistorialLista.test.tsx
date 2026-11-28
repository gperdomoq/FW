import userEvent from "@testing-library/user-event";
import { render, screen, waitFor, within } from "@/test-utils/render";
import { responderComoElBack } from "@/test-utils/api-mock";
import HistorialLista from "../HistorialLista";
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

// Hace que el back falle SOLO en /historial con ese método; lo demás lo atiende la API falsa
function fallarHistorial(metodo: string) {
  global.fetch = jest.fn(async (entrada: RequestInfo | URL, init?: RequestInit) =>
    String(entrada).includes("/historial") && (init?.method ?? "GET") === metodo
      ? ({ ok: false, status: 500, json: async () => ({ message: "Error" }) } as Response)
      : responderComoElBack(entrada, init),
  ) as jest.Mock;
}

describe("Historial contra el back", () => {
  const fetchOriginal = global.fetch;
  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  describe("HU09 — Consultar historial", () => {
    it("caso exitoso: muestra las entradas registradas del usuario", async () => {
      const usuario = seedUsuarioLogueado();
      store.addHistoryEntry(usuario.id, { type: "busqueda", label: "Chapinero" });
      store.addHistoryEntry(usuario.id, { type: "zona", label: "Teusaquillo" });
      render(<HistorialLista />);

      const items = await screen.findAllByTestId("item-historial");
      expect(items).toHaveLength(2);
    });

    it("caso que falla: sin sesión iniciada no se puede ver el historial", async () => {
      render(<HistorialLista />);

      expect(
        await screen.findByText("Debes iniciar sesión para ver tu historial."),
      ).toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "Tu historial" })).not.toBeInTheDocument();
    });

    it("caso exitoso: sin actividad registrada muestra el estado vacío", async () => {
      seedUsuarioLogueado();
      render(<HistorialLista />);

      expect(await screen.findByTestId("historial-vacio")).toHaveTextContent(
        "Aún no tienes actividad registrada.",
      );
    });

    it("caso que falla: si el back no responde al cargar, avisa del error y no dice 'sin actividad'", async () => {
      seedUsuarioLogueado();
      fallarHistorial("GET");
      render(<HistorialLista />);

      expect(await screen.findByTestId("error-historial")).toBeInTheDocument();
      expect(screen.queryByTestId("historial-vacio")).not.toBeInTheDocument();
    });
  });

  describe("HU10 — Filtrar historial", () => {
    it("caso exitoso: filtra por tipo y muestra solo esas entradas", async () => {
      const usuario = seedUsuarioLogueado();
      store.addHistoryEntry(usuario.id, { type: "busqueda", label: "Chapinero" });
      store.addHistoryEntry(usuario.id, { type: "zona", label: "Teusaquillo" });
      const user = userEvent.setup();
      render(<HistorialLista />);

      await user.click(await screen.findByTestId("filtro-busqueda"));

      const items = screen.getAllByTestId("item-historial");
      expect(items).toHaveLength(1);
      expect(items[0]).toHaveTextContent("Chapinero");
    });

    it("caso que falla: un filtro sin resultados muestra el mensaje de vacío", async () => {
      const usuario = seedUsuarioLogueado();
      store.addHistoryEntry(usuario.id, { type: "busqueda", label: "Chapinero" });
      const user = userEvent.setup();
      render(<HistorialLista />);

      await user.click(await screen.findByTestId("filtro-apartamento"));

      expect(await screen.findByTestId("historial-filtro-vacio")).toHaveTextContent(
        "No hay resultados para este filtro.",
      );
    });

    it("caso exitoso: volver a 'Todo' muestra de nuevo todas las entradas", async () => {
      const usuario = seedUsuarioLogueado();
      store.addHistoryEntry(usuario.id, { type: "busqueda", label: "Chapinero" });
      store.addHistoryEntry(usuario.id, { type: "zona", label: "Teusaquillo" });
      const user = userEvent.setup();
      render(<HistorialLista />);

      await user.click(await screen.findByTestId("filtro-busqueda"));
      await user.click(screen.getByTestId("filtro-all"));

      expect(screen.getAllByTestId("item-historial")).toHaveLength(2);
    });
  });

  describe("HU11 — Eliminar entrada del historial", () => {
    it("caso exitoso: elimina una entrada y desaparece de la lista", async () => {
      const usuario = seedUsuarioLogueado();
      store.addHistoryEntry(usuario.id, { type: "busqueda", label: "Chapinero" });
      const user = userEvent.setup();
      render(<HistorialLista />);

      await user.click(await screen.findByTestId("btn-eliminar-entrada"));

      await waitFor(() =>
        expect(screen.queryByTestId("item-historial")).not.toBeInTheDocument(),
      );
      expect(store.getHistory(usuario.id)).toHaveLength(0);
    });

    it("caso que falla: eliminar una entrada no borra las demás", async () => {
      const usuario = seedUsuarioLogueado();
      store.addHistoryEntry(usuario.id, { type: "busqueda", label: "Chapinero" });
      store.addHistoryEntry(usuario.id, { type: "zona", label: "Teusaquillo" });
      const user = userEvent.setup();
      render(<HistorialLista />);

      const items = await screen.findAllByTestId("item-historial");
      await user.click(within(items[0]).getByTestId("btn-eliminar-entrada"));

      await waitFor(() => expect(screen.getAllByTestId("item-historial")).toHaveLength(1));
      expect(store.getHistory(usuario.id)).toHaveLength(1);
    });

    it("caso exitoso: al eliminar la última entrada aparece el estado vacío", async () => {
      const usuario = seedUsuarioLogueado();
      store.addHistoryEntry(usuario.id, { type: "busqueda", label: "Chapinero" });
      const user = userEvent.setup();
      render(<HistorialLista />);

      await user.click(await screen.findByTestId("btn-eliminar-entrada"));

      expect(await screen.findByTestId("historial-vacio")).toBeInTheDocument();
    });

    it("caso que falla: si el back da error al eliminar, la entrada se queda y avisa", async () => {
      const usuario = seedUsuarioLogueado();
      store.addHistoryEntry(usuario.id, { type: "busqueda", label: "Chapinero" });
      fallarHistorial("DELETE");
      const user = userEvent.setup();
      render(<HistorialLista />);

      await user.click(await screen.findByTestId("btn-eliminar-entrada"));

      expect(await screen.findByTestId("error-historial")).toBeInTheDocument();
      expect(screen.getAllByTestId("item-historial")).toHaveLength(1);
      expect(store.getHistory(usuario.id)).toHaveLength(1);
    });
  });

  describe("HU12 — Vaciar historial", () => {
    it("caso exitoso: vacía todo el historial tras confirmar", async () => {
      const usuario = seedUsuarioLogueado();
      store.addHistoryEntry(usuario.id, { type: "busqueda", label: "Chapinero" });
      store.addHistoryEntry(usuario.id, { type: "zona", label: "Teusaquillo" });
      const user = userEvent.setup();
      render(<HistorialLista />);

      await user.click(await screen.findByTestId("btn-vaciar-historial"));
      await user.click(screen.getByTestId("btn-confirmar"));

      expect(await screen.findByTestId("historial-vacio")).toBeInTheDocument();
      expect(store.getHistory(usuario.id)).toHaveLength(0);
    });

    it("caso que falla: cancelar el vaciado conserva las entradas", async () => {
      const usuario = seedUsuarioLogueado();
      store.addHistoryEntry(usuario.id, { type: "busqueda", label: "Chapinero" });
      const user = userEvent.setup();
      render(<HistorialLista />);

      await user.click(await screen.findByTestId("btn-vaciar-historial"));
      await user.click(screen.getByRole("button", { name: "Cancelar" }));

      expect(screen.getAllByTestId("item-historial")).toHaveLength(1);
      expect(store.getHistory(usuario.id)).toHaveLength(1);
    });

    it("caso exitoso: el botón de vaciar no aparece si no hay actividad", async () => {
      seedUsuarioLogueado();
      render(<HistorialLista />);

      await screen.findByTestId("historial-vacio");
      expect(screen.queryByTestId("btn-vaciar-historial")).not.toBeInTheDocument();
    });

    it("caso que falla: si el back da error al vaciar, las entradas se conservan y avisa", async () => {
      const usuario = seedUsuarioLogueado();
      store.addHistoryEntry(usuario.id, { type: "busqueda", label: "Chapinero" });
      fallarHistorial("DELETE");
      const user = userEvent.setup();
      render(<HistorialLista />);

      await user.click(await screen.findByTestId("btn-vaciar-historial"));
      await user.click(screen.getByTestId("btn-confirmar"));

      expect(await screen.findByTestId("error-historial")).toBeInTheDocument();
      expect(screen.getAllByTestId("item-historial")).toHaveLength(1);
      expect(store.getHistory(usuario.id)).toHaveLength(1);
    });
  });
});