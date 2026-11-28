import userEvent from "@testing-library/user-event";
import { render, screen } from "@/test-utils/render";
import { mockPush, mockReplace, mockBack } from "@/test-utils/navigation";
import NuevoTemaPage from "@/app/[locale]/foro/nuevo/page";
import * as store from "@/lib/storage";
import { temasForoSeed } from "@/data/foro";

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
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<NuevoTemaPage />);

    await user.type(await screen.findByTestId("input-tema-titulo"), "¿Cómo es vivir en Chapinero?");
    await user.type(screen.getByTestId("input-tema-contenido"), "Quiero saber si es seguro salir de noche por ahí.");
    await user.click(screen.getByTestId("submit-tema"));

    const temas = store.getTemasForo();
    expect(temas).toHaveLength(temasForoSeed.length + 1);
    const nuevo = temas.find((t) => t.titulo === "¿Cómo es vivir en Chapinero?")!;
    expect(nuevo.zonaId).toBe("1");
    expect(mockPush).toHaveBeenCalledWith(`/es/foro/${nuevo.id}`);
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
    expect(store.getTemasForo()).toHaveLength(temasForoSeed.length);
  });

  it("caso que falla: sin sesión iniciada pide iniciar sesión en vez de mostrar el formulario", async () => {
    render(<NuevoTemaPage />);

    expect(await screen.findByText("Inicia sesión para publicar un tema.")).toBeInTheDocument();
    expect(screen.queryByTestId("submit-tema")).not.toBeInTheDocument();
  });
});
