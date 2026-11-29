import userEvent from "@testing-library/user-event";
import { render, screen, within } from "@/test-utils/render";
import { estadoApiMock, sembrarAlerta } from "@/test-utils/api-mock";
import AlertasLista from "../AlertasLista";
import * as store from "@/lib/storage";

// la API falsa reconoce a la persona por la sesión, igual que el back por el token
function seedUsuarioLogueado() {
  const user = store.createUser({ name: "Ana Torres", email: "ana@example.com", password: "claveSegura123" });
  store.setSessionUserId(user.id);
  return user;
}

describe("HU35 — Listar mis alertas", () => {
  it("caso exitoso: muestra las alertas creadas por el usuario", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarAlerta(usuario.id);
    render(<AlertasLista />);

    expect(await screen.findAllByTestId("item-alerta")).toHaveLength(1);
    expect(screen.getByText("Chapinero")).toBeInTheDocument();
  });

  it("caso que falla: sin sesión iniciada no se pueden ver las alertas", async () => {
    render(<AlertasLista />);

    expect(await screen.findByText("Inicia sesión para crear y ver tus alertas.")).toBeInTheDocument();
    expect(screen.queryByTestId("item-alerta")).not.toBeInTheDocument();
  });

  it("caso exitoso: sin alertas creadas muestra el estado vacío", async () => {
    seedUsuarioLogueado();
    render(<AlertasLista />);

    expect(await screen.findByTestId("alertas-vacio")).toBeInTheDocument();
  });

  it("caso que falla: no muestra las alertas de otra persona", async () => {
    seedUsuarioLogueado();
    sembrarAlerta("otra-persona");
    render(<AlertasLista />);

    expect(await screen.findByTestId("alertas-vacio")).toBeInTheDocument();
    expect(screen.queryByTestId("item-alerta")).not.toBeInTheDocument();
  });
});

describe("HU33 — Pausar y activar alertas", () => {
  it("caso exitoso: pausar una alerta la deja inactiva en el back", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarAlerta(usuario.id);
    const user = userEvent.setup();
    render(<AlertasLista />);

    await user.click(await screen.findByTestId("btn-alternar-alerta"));

    expect(await screen.findByText("Pausada")).toBeInTheDocument();
    expect(estadoApiMock.alertasDe(usuario.id)[0].activa).toBe(false);
  });
});

describe("HU34 — Eliminar alerta", () => {
  it("caso exitoso: elimina la alerta tras confirmar", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarAlerta(usuario.id);
    const user = userEvent.setup();
    render(<AlertasLista />);

    await user.click(await screen.findByTestId("btn-eliminar-alerta"));
    await user.click(screen.getByTestId("btn-confirmar"));

    expect(await screen.findByTestId("alertas-vacio")).toBeInTheDocument();
    expect(estadoApiMock.alertasDe(usuario.id)).toHaveLength(0);
  });

  it("caso que falla: cancelar la eliminación conserva la alerta", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarAlerta(usuario.id);
    const user = userEvent.setup();
    render(<AlertasLista />);

    await user.click(await screen.findByTestId("btn-eliminar-alerta"));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.getByTestId("item-alerta")).toBeInTheDocument();
    expect(estadoApiMock.alertasDe(usuario.id)).toHaveLength(1);
  });

  it("caso exitoso: eliminar una alerta no borra las demás del usuario", async () => {
    const usuario = seedUsuarioLogueado();
    sembrarAlerta(usuario.id);
    sembrarAlerta(usuario.id, { zonaId: 2, indicador: "transporte", condicion: "menorQue", umbral: 30 });
    const user = userEvent.setup();
    render(<AlertasLista />);

    const items = await screen.findAllByTestId("item-alerta");
    expect(items).toHaveLength(2);
    await user.click(within(items[0]).getByTestId("btn-eliminar-alerta"));
    await user.click(screen.getByTestId("btn-confirmar"));

    expect(await screen.findAllByTestId("item-alerta")).toHaveLength(1);
    expect(estadoApiMock.alertasDe(usuario.id)).toHaveLength(1);
  });
});
