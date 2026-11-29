import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@/test-utils/render";
import { mockPush, mockReplace, mockBack } from "@/test-utils/navigation";
import { estadoApiMock, sembrarAlerta } from "@/test-utils/api-mock";
import EditarAlertaPage from "@/app/[locale]/alertas/[id]/editar/page";
import * as store from "@/lib/storage";

const mockParamsRef = { id: "" };

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: mockBack }),
  usePathname: () => "/es/alertas/editar",
  useParams: () => ({ locale: "es", id: mockParamsRef.id }),
  useSearchParams: () => new URLSearchParams(),
}));

function seedUsuarioLogueado() {
  const user = store.createUser({ name: "Ana Torres", email: "ana@example.com", password: "claveSegura123" });
  store.setSessionUserId(user.id);
  return user;
}

describe("HU33 — Editar alerta", () => {
  it("caso exitoso: cambia el umbral y guarda los cambios", async () => {
    const usuario = seedUsuarioLogueado();
    const alerta = sembrarAlerta(usuario.id);
    mockParamsRef.id = String(alerta.id);
    const user = userEvent.setup();
    render(<EditarAlertaPage />);

    const campoUmbral = await screen.findByTestId("input-alerta-umbral");
    expect(campoUmbral).toHaveValue(50);
    await user.clear(campoUmbral);
    await user.type(campoUmbral, "70");
    await user.click(screen.getByTestId("submit-alerta"));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/es/alertas?editada=1"));
    expect(estadoApiMock.alertasDe(usuario.id)[0].umbral).toBe(70);
  });

  it("caso que falla: dejar el umbral vacío muestra el error y no guarda", async () => {
    const usuario = seedUsuarioLogueado();
    const alerta = sembrarAlerta(usuario.id);
    mockParamsRef.id = String(alerta.id);
    const user = userEvent.setup();
    render(<EditarAlertaPage />);

    const campoUmbral = await screen.findByTestId("input-alerta-umbral");
    await user.clear(campoUmbral);
    await user.click(screen.getByTestId("submit-alerta"));

    expect(await screen.findByTestId("error-alerta-umbral")).toBeInTheDocument();
    expect(estadoApiMock.alertasDe(usuario.id)[0].umbral).toBe(50);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("caso que falla: una alerta que no existe muestra el mensaje correspondiente", async () => {
    seedUsuarioLogueado();
    mockParamsRef.id = "id-que-no-existe";
    render(<EditarAlertaPage />);

    expect(await screen.findByText("Esta alerta no existe o fue eliminada.")).toBeInTheDocument();
  });

  it("caso que falla: la alerta de otra persona se ve como si no existiera", async () => {
    seedUsuarioLogueado();
    const ajena = sembrarAlerta("otra-persona");
    mockParamsRef.id = String(ajena.id);
    render(<EditarAlertaPage />);

    expect(await screen.findByText("Esta alerta no existe o fue eliminada.")).toBeInTheDocument();
  });
});
