import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@/test-utils/render";
import { responderComoElBack } from "@/test-utils/api-mock";
import PreferenciasForm from "../PreferenciasForm";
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

// Hace que el back falle SOLO en /preferencias/me; lo demás lo atiende la API falsa
function fallarPreferencias(metodo: string) {
  global.fetch = jest.fn(async (entrada: RequestInfo | URL, init?: RequestInit) =>
    String(entrada).includes("/preferencias/") && (init?.method ?? "GET") === metodo
      ? ({ ok: false, status: 500, json: async () => ({ message: "Error" }) } as Response)
      : responderComoElBack(entrada, init),
  ) as jest.Mock;
}

describe("Preferencias contra el back", () => {
  const fetchOriginal = global.fetch;
  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  describe("HU05 — Configurar preferencias", () => {
    it("caso exitoso: selecciona un nivel y guarda la preferencia", async () => {
      const usuario = seedUsuarioLogueado();
      const testUser = userEvent.setup();
      render(<PreferenciasForm />);

      await testUser.click(await screen.findByTestId("pref-transporte-5"));
      await testUser.click(screen.getByRole("button", { name: "Guardar preferencias" }));

      expect(await screen.findByText("¡Preferencias guardadas!")).toBeInTheDocument();
      expect(store.getPreferences(usuario.id)?.transporte).toBe(5);
    });

    it("caso que falla: sin sesión iniciada no se muestra el formulario", async () => {
      render(<PreferenciasForm />);

      expect(
        await screen.findByText("Debes iniciar sesión para ver tus preferencias."),
      ).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Guardar preferencias" })).not.toBeInTheDocument();
    });

    it("caso que falla: si el back da error al guardar, avisa y no dice que guardó", async () => {
      seedUsuarioLogueado();
      fallarPreferencias("PUT");
      const user = userEvent.setup();
      render(<PreferenciasForm />);

      await user.click(await screen.findByTestId("pref-transporte-5"));
      await user.click(screen.getByRole("button", { name: "Guardar preferencias" }));

      expect(await screen.findByTestId("error-preferencias")).toBeInTheDocument();
      expect(screen.queryByText("¡Preferencias guardadas!")).not.toBeInTheDocument();
    });

    it("caso exitoso: sin preferencias previas, parte de los valores por defecto (3 — Neutro)", async () => {
      seedUsuarioLogueado();
      render(<PreferenciasForm />);

      for (const c of ["transporte", "precio", "seguridad", "calidadAire", "restaurantesOcio", "serviciosEsenciales"]) {
        expect(await screen.findByTestId(`pref-${c}-3`)).toHaveAttribute("aria-pressed", "true");
      }
    });
  });

  describe("HU06 — Editar preferencias", () => {
    it("caso exitoso: edita un valor ya guardado y el cambio persiste", async () => {
      const usuario = seedUsuarioLogueado();
      store.savePreferences(usuario.id, store.DEFAULT_PREFERENCES);
      const user = userEvent.setup();
      render(<PreferenciasForm />);

      await user.click(await screen.findByTestId("pref-precio-1"));
      await user.click(screen.getByRole("button", { name: "Guardar preferencias" }));

      expect(await screen.findByText("¡Preferencias guardadas!")).toBeInTheDocument();
      expect(store.getPreferences(usuario.id)?.precio).toBe(1);
    });

    it("caso que falla: si cambia un valor pero no guarda, no persiste", async () => {
      const usuario = seedUsuarioLogueado();
      store.savePreferences(usuario.id, store.DEFAULT_PREFERENCES);
      const user = userEvent.setup();
      render(<PreferenciasForm />);

      await user.click(await screen.findByTestId("pref-seguridad-5"));

      expect(store.getPreferences(usuario.id)?.seguridad).toBe(3);
    });

    it("caso exitoso: editar dos criterios y guardar una sola vez persiste ambos", async () => {
      const usuario = seedUsuarioLogueado();
      store.savePreferences(usuario.id, store.DEFAULT_PREFERENCES);
      const user = userEvent.setup();
      render(<PreferenciasForm />);

      await user.click(await screen.findByTestId("pref-calidadAire-2"));
      await user.click(screen.getByTestId("pref-restaurantesOcio-4"));
      await user.click(screen.getByRole("button", { name: "Guardar preferencias" }));

      expect(await screen.findByText("¡Preferencias guardadas!")).toBeInTheDocument();
      const guardadas = store.getPreferences(usuario.id);
      expect(guardadas?.calidadAire).toBe(2);
      expect(guardadas?.restaurantesOcio).toBe(4);
    });
  });

  describe("HU07 — Consultar preferencias", () => {
    it("caso exitoso: muestra los valores previamente guardados como seleccionados", async () => {
      const usuario = seedUsuarioLogueado();
      store.savePreferences(usuario.id, {
        ...store.DEFAULT_PREFERENCES,
        serviciosEsenciales: 4,
      });
      render(<PreferenciasForm />);

    
      await waitFor(() =>
        expect(screen.getByTestId("pref-serviciosEsenciales-4")).toHaveAttribute(
          "aria-pressed",
          "true",
        ),
      );
    });

    it("caso exitoso: muestra el nombre y la descripción de los 6 criterios", async () => {
      seedUsuarioLogueado();
      render(<PreferenciasForm />);

      expect(await screen.findByText("Transporte público")).toBeInTheDocument();
      expect(screen.getByText("Acceso a metro, autobús y tren")).toBeInTheDocument();
      expect(screen.getByText("Servicios esenciales")).toBeInTheDocument();
    });

    it("caso que falla: sin sesión no se puede consultar nada", () => {
      render(<PreferenciasForm />);

      expect(screen.queryByText("Mis preferencias")).not.toBeInTheDocument();
    });

    it("caso que falla: si el back no responde al cargar, muestra el aviso de error", async () => {
      seedUsuarioLogueado();
      fallarPreferencias("GET");
      render(<PreferenciasForm />);

      expect(await screen.findByTestId("error-preferencias")).toBeInTheDocument();
    });


    it("caso exitoso: si la persona elige antes de que lleguen las guardadas, no se le pisa lo elegido", async () => {
      const usuario = seedUsuarioLogueado();
      store.savePreferences(usuario.id, { ...store.DEFAULT_PREFERENCES, seguridad: 5 });

      // la respuesta de GET /preferencias/me se retiene hasta que el test la suelte
      let soltar!: () => void;
      const llegada = new Promise<void>((resolve) => {
        soltar = resolve;
      });
      global.fetch = jest.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
        if (String(entrada).includes("/preferencias/me") && (init?.method ?? "GET") === "GET") {
          await llegada;
        }
        return responderComoElBack(entrada, init);
      }) as jest.Mock;

      const user = userEvent.setup();
      render(<PreferenciasForm />);

      
      await user.click(await screen.findByTestId("pref-precio-1"));
      soltar();

      // llegan las guardadas
      await waitFor(() =>
        expect(screen.getByTestId("pref-seguridad-5")).toHaveAttribute("aria-pressed", "true"),
      );
      expect(screen.getByTestId("pref-precio-1")).toHaveAttribute("aria-pressed", "true");
    });

  });

  describe("HU08 — Restablecer preferencias", () => {
    it("caso exitoso: restablece los valores por defecto tras confirmar", async () => {
      const usuario = seedUsuarioLogueado();
      store.savePreferences(usuario.id, { ...store.DEFAULT_PREFERENCES, seguridad: 5 });
      const user = userEvent.setup();
      render(<PreferenciasForm />);

      await user.click(await screen.findByRole("button", { name: "Restablecer valores" }));
      await user.click(screen.getByTestId("btn-confirmar"));

      expect(await screen.findByText("Preferencias restablecidas")).toBeInTheDocument();
      expect(store.getPreferences(usuario.id)?.seguridad).toBe(3);
    });

    it("caso que falla: cancelar el restablecimiento conserva el valor personalizado", async () => {
      const usuario = seedUsuarioLogueado();
      store.savePreferences(usuario.id, { ...store.DEFAULT_PREFERENCES, seguridad: 5 });
      const user = userEvent.setup();
      render(<PreferenciasForm />);

      await user.click(await screen.findByRole("button", { name: "Restablecer valores" }));
      await user.click(screen.getByRole("button", { name: "Cancelar" }));

      expect(store.getPreferences(usuario.id)?.seguridad).toBe(5);
    });

    it("caso exitoso: el diálogo de confirmación muestra el título correcto", async () => {
      seedUsuarioLogueado();
      const user = userEvent.setup();
      render(<PreferenciasForm />);

      await user.click(await screen.findByRole("button", { name: "Restablecer valores" }));

      expect(screen.getByText("¿Restablecer preferencias?")).toBeInTheDocument();
    });
  });
});