import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@/test-utils/render";
import { mockPush, mockReplace, mockBack } from "@/test-utils/navigation";
import { estadoApiMock } from "@/test-utils/api-mock";
import NuevaAlertaPage from "@/app/[locale]/alertas/nueva/page";
import * as store from "@/lib/storage";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: mockBack }),
  usePathname: () => "/es/alertas/nueva",
  useParams: () => ({ locale: "es" }),
  useSearchParams: () => new URLSearchParams("zonaId=1"),
}));

function seedUsuarioLogueado() {
  const user = store.createUser({ name: "Ana Torres", email: "ana@example.com", password: "claveSegura123" });
  store.setSessionUserId(user.id);
  return user;
}

describe("HU32 — Crear alerta", () => {
  it("caso exitoso: crea la alerta con la zona precargada y navega al listado", async () => {
    const usuario = seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<NuevaAlertaPage />);

    expect(await screen.findByTestId("input-alerta-zona")).toHaveValue("1");

    await user.selectOptions(screen.getByTestId("input-alerta-indicador"), "seguridad");
    await user.type(screen.getByTestId("input-alerta-umbral"), "50");
    await user.click(screen.getByTestId("submit-alerta"));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/es/alertas?creada=Chapinero"));
    expect(estadoApiMock.alertasDe(usuario.id)).toHaveLength(1);
    expect(estadoApiMock.alertasDe(usuario.id)[0]).toMatchObject({
      zonaId: 1,
      indicador: "seguridad",
      umbral: 50,
    });
  });

  it("caso que falla: sin elegir zona no se puede guardar la alerta", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<NuevaAlertaPage />);

    await user.selectOptions(await screen.findByTestId("input-alerta-zona"), "");
    await user.type(screen.getByTestId("input-alerta-umbral"), "50");
    await user.click(screen.getByTestId("submit-alerta"));

    expect(await screen.findByTestId("error-alerta-zona")).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("caso que falla: un valor límite fuera de 0 a 100 no se guarda", async () => {
    const usuario = seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<NuevaAlertaPage />);

    await user.type(await screen.findByTestId("input-alerta-umbral"), "150");
    await user.click(screen.getByTestId("submit-alerta"));

    expect(await screen.findByTestId("error-alerta-umbral")).toHaveTextContent("entre 0 y 100");
    expect(mockPush).not.toHaveBeenCalled();
    expect(estadoApiMock.alertasDe(usuario.id)).toHaveLength(0);
  });

  it("caso que falla: sin sesión iniciada pide iniciar sesión en vez de mostrar el formulario", async () => {
    render(<NuevaAlertaPage />);

    expect(await screen.findByText("Inicia sesión para crear y ver tus alertas.")).toBeInTheDocument();
    expect(screen.queryByTestId("submit-alerta")).not.toBeInTheDocument();
  });
});
