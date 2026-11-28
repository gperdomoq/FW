import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@/test-utils/render";
import { mockPush } from "@/test-utils/navigation";
import { responderComoElBack } from "@/test-utils/api-mock";
import RegistroPage from "./page";
import * as store from "@/lib/storage";

describe("HU01 — Registrar usuario", () => {
  const fetchOriginal = global.fetch;

  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  async function llenarYEnviar(nombre: string, correo: string, clave: string) {
    const user = userEvent.setup();
    render(<RegistroPage />);
    await user.type(screen.getByLabelText("Nombre completo"), nombre);
    await user.type(screen.getByLabelText("Correo electrónico"), correo);
    await user.type(screen.getByLabelText("Contraseña"), clave);
    await user.click(screen.getByRole("button", { name: "Registrarme" }));
  }

  it("caso exitoso: registra un usuario, entra con sesión y navega al inicio", async () => {
    await llenarYEnviar("Ana Torres", "ana@example.com", "claveSegura123");

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/es"));
    const creado = store.findUserByEmail("ana@example.com");
    expect(creado).toBeTruthy();
    // el registro no devuelve token: el front hace login justo después,
    // y el back falso deja la sesión de quien entró
    expect(store.getSessionUserId()).toBe(creado?.id);
  });

  it("caso que falla: muestra errores de validación y no navega si el formulario está vacío", async () => {
    const user = userEvent.setup();
    render(<RegistroPage />);

    await user.click(screen.getByRole("button", { name: "Registrarme" }));

    expect(await screen.findByText("Debe tener al menos 2 caracteres")).toBeInTheDocument();
    expect(screen.getByText("Correo electrónico inválido")).toBeInTheDocument();
    expect(screen.getByText("La contraseña debe tener al menos 8 caracteres")).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("caso que falla: no permite registrar dos cuentas con el mismo correo (409)", async () => {
    store.createUser({ name: "Existente", email: "ya@example.com", password: "otraClave123" });

    await llenarYEnviar("Ana Torres", "ya@example.com", "claveSegura123");

    expect(await screen.findByText("Ya existe una cuenta con este correo")).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("caso que falla: si el back responde un error inesperado muestra el aviso general", async () => {
    global.fetch = jest.fn(async (entrada: RequestInfo | URL, init?: RequestInit) =>
      String(entrada).endsWith("/auth/register")
        ? ({ ok: false, status: 500, json: async () => ({ message: "Error" }) } as Response)
        : responderComoElBack(entrada, init),
    ) as jest.Mock;

    await llenarYEnviar("Ana Torres", "ana@example.com", "claveSegura123");

    expect(
      await screen.findByText("No pudimos crear la cuenta. Inténtalo de nuevo"),
    ).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });
});