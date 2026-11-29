import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@/test-utils/render";
import { mockPush, mockReplace, mockBack } from "@/test-utils/navigation";
import { estadoApiMock } from "@/test-utils/api-mock";
import NuevoTemaPage from "@/app/[locale]/foro/nuevo/page";
import * as store from "@/lib/storage";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: mockBack }),
  usePathname: () => "/es/foro/nuevo",
  useParams: () => ({ locale: "es" }),
  useSearchParams: () => new URLSearchParams("zonaId=1"),
}));

function seedUsuarioLogueado() {
  const user = store.createUser({ name: "Ana Torres", email: "ana@example.com", password: "claveSegura123" });
  store.setSessionUserId(user.id);
  return user;
}

describe("HU39 — Crear publicación en el foro", () => {
  it("caso exitoso: publica el tema y navega a su detalle", async () => {
    const usuario = seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<NuevoTemaPage />);

    await user.type(await screen.findByTestId("input-tema-titulo"), "¿Cómo es vivir en Chapinero?");
    await user.type(screen.getByTestId("input-tema-contenido"), "Quiero saber si es seguro salir de noche por ahí.");
    await user.click(screen.getByTestId("submit-tema"));

    await waitFor(() => expect(estadoApiMock.temas()).toHaveLength(1));
    const nuevo = estadoApiMock.temas()[0];
    expect(nuevo).toMatchObject({
      titulo: "¿Cómo es vivir en Chapinero?",
      zonaId: 1,
      userId: usuario.id,
      autor: "Ana Torres",
    });
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith(`/es/foro/${nuevo.id}`));
  });

  it("caso exitoso: un tema sin zona se publica como tema general", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<NuevoTemaPage />);

    await user.selectOptions(await screen.findByTestId("input-tema-zona"), "");
    await user.type(screen.getByTestId("input-tema-titulo"), "Consejos para mudarse a Bogotá");
    await user.type(screen.getByTestId("input-tema-contenido"), "¿Qué recomiendan tener en cuenta al llegar?");
    await user.click(screen.getByTestId("submit-tema"));

    await waitFor(() => expect(estadoApiMock.temas()).toHaveLength(1));
    expect(estadoApiMock.temas()[0].zonaId).toBeNull();
  });

  it("caso que falla: un título muy corto muestra el error de validación", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<NuevoTemaPage />);

    await user.type(await screen.findByTestId("input-tema-titulo"), "Hola");
    await user.type(screen.getByTestId("input-tema-contenido"), "Contenido con más de quince caracteres.");
    await user.click(screen.getByTestId("submit-tema"));

    expect(await screen.findByTestId("error-tema-titulo")).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
    expect(estadoApiMock.temas()).toHaveLength(0);
  });

  it("caso que falla: si el back rechaza la publicación muestra el error y no navega", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<NuevoTemaPage />);

    await user.type(await screen.findByTestId("input-tema-titulo"), "¿Cómo es vivir en Chapinero?");
    await user.type(screen.getByTestId("input-tema-contenido"), "Quiero saber si es seguro salir de noche por ahí.");
    // la próxima petición falla
    (global.fetch as jest.Mock).mockRejectedValueOnce(new Error("sin conexión"));
    await user.click(screen.getByTestId("submit-tema"));

    expect(await screen.findByTestId("error-submit-tema")).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("caso que falla: sin sesión iniciada pide iniciar sesión en vez de mostrar el formulario", async () => {
    render(<NuevoTemaPage />);

    expect(await screen.findByText("Inicia sesión para publicar un tema.")).toBeInTheDocument();
    expect(screen.queryByTestId("submit-tema")).not.toBeInTheDocument();
  });
});
