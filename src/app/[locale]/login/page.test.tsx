import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@/test-utils/render";
import { mockPush } from "@/test-utils/navigation";
import { responderComoElBack } from "@/test-utils/api-mock";
import LoginPage from "./page";
import * as store from "@/lib/storage";

describe("HU02 — Iniciar sesión", () => {
  // en algunas pruebas se reemplaza fetch para simular un error del back;
  // aquí se guarda el original para devolverlo al terminar cada prueba
  const fetchOriginal = global.fetch;

  beforeEach(() => {
    store.createUser({ name: "Ana Torres", email: "ana@example.com", password: "claveSegura123" });
  });

  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  // llena el formulario y lo envía, para no repetir lo mismo en cada prueba
  async function llenarYEnviar(correo: string, clave: string) {
    const user = userEvent.setup();
    render(<LoginPage />);
    await user.type(screen.getByLabelText("Correo electrónico"), correo);
    await user.type(screen.getByLabelText("Contraseña"), clave);
    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));
  }

  it("caso exitoso: inicia sesión con credenciales válidas y navega a zonas", async () => {
    await llenarYEnviar("ana@example.com", "claveSegura123");

    //  hay que esperar a que responda el back
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/es/zonas"));
    // el back falso deja la sesión de Ana
    expect(store.getSessionUserId()).toBe(store.findUserByEmail("ana@example.com")?.id);
  });

  it("caso que falla: correo inexistente muestra error y no navega", async () => {
    await llenarYEnviar("nadie@example.com", "cualquierCosa123");

    expect(await screen.findByText("Correo o contraseña incorrectos")).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("caso que falla: contraseña incorrecta para un correo válido no autentica", async () => {
    await llenarYEnviar("ana@example.com", "claveIncorrecta");

    expect(await screen.findByText("Correo o contraseña incorrectos")).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
    expect(store.getSessionUserId()).toBeNull();
  });

  it("caso que falla: demasiados intentos (429 del throttle del back) muestra el aviso", async () => {
    // solo el login responde 429
    global.fetch = jest.fn(async (entrada: RequestInfo | URL, init?: RequestInit) =>
      String(entrada).endsWith("/auth/login")
        ? ({ ok: false, status: 429, json: async () => ({ message: "Too Many Requests" }) } as Response)
        : responderComoElBack(entrada, init),
    ) as jest.Mock;

    await llenarYEnviar("ana@example.com", "claveSegura123");

    expect(
      await screen.findByText("Demasiados intentos. Espera un minuto e inténtalo de nuevo"),
    ).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("caso que falla: si el back no responde muestra el error de conexión", async () => {
    // fect error igual que back apagado
    global.fetch = jest.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
      if (String(entrada).endsWith("/auth/login")) throw new TypeError("Failed to fetch");
      return responderComoElBack(entrada, init);
    }) as jest.Mock;

    await llenarYEnviar("ana@example.com", "claveSegura123");

    expect(
      await screen.findByText("No pudimos conectar con el servidor. Inténtalo de nuevo"),
    ).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });
});