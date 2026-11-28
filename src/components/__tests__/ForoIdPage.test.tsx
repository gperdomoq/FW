import userEvent from "@testing-library/user-event";
import { render, screen } from "@/test-utils/render";
import { mockPush, mockReplace, mockBack } from "@/test-utils/navigation";
import TemaForoPage from "@/app/[locale]/foro/[id]/page";
import * as store from "@/lib/storage";

const mockParamsRef = { id: "" };

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: mockBack }),
  usePathname: () => "/es/foro/tema",
  useParams: () => ({ locale: "es", id: mockParamsRef.id }),
  useSearchParams: () => new URLSearchParams(),
}));

function seedUsuario(nombre: string) {
  return store.createUser({ name: nombre, email: `${nombre.toLowerCase()}@example.com`, password: "claveSegura123" });
}

function seedTema(userId: string, autor: string) {
  return store.crearTemaForo({
    userId,
    autor,
    titulo: "Tema de prueba para comentarios",
    contenido: "Contenido inicial del tema de prueba.",
  });
}

describe("HU40 — Comentar publicación del foro", () => {
  it("caso exitoso: publica un comentario y aparece en la conversación", async () => {
    const usuario = seedUsuario("Ana Torres");
    store.setSessionUserId(usuario.id);
    const tema = seedTema(usuario.id, usuario.name);
    mockParamsRef.id = tema.id;
    const user = userEvent.setup();
    render(<TemaForoPage />);

    await user.type(await screen.findByTestId("input-nuevo-comentario"), "Yo viví ahí y me encantó.");
    await user.click(screen.getByTestId("submit-comentario"));

    expect(await screen.findByTestId("item-comentario")).toHaveTextContent("Yo viví ahí y me encantó.");
    expect(store.getComentariosForo(tema.id)).toHaveLength(1);
  });

  it("caso que falla: sin sesión iniciada no se puede comentar", async () => {
    const autor = seedUsuario("Ana Torres");
    const tema = seedTema(autor.id, autor.name);
    mockParamsRef.id = tema.id;
    render(<TemaForoPage />);

    expect(await screen.findByText("Inicia sesión para comentar en este tema.")).toBeInTheDocument();
    expect(screen.queryByTestId("input-nuevo-comentario")).not.toBeInTheDocument();
  });

  it("caso que falla: un comentario vacío no se publica", async () => {
    const usuario = seedUsuario("Ana Torres");
    store.setSessionUserId(usuario.id);
    const tema = seedTema(usuario.id, usuario.name);
    mockParamsRef.id = tema.id;
    const user = userEvent.setup();
    render(<TemaForoPage />);

    await screen.findByTestId("input-nuevo-comentario");
    await user.click(screen.getByTestId("submit-comentario"));

    expect(store.getComentariosForo(tema.id)).toHaveLength(0);
    expect(screen.queryByTestId("item-comentario")).not.toBeInTheDocument();
  });
});

describe("HU41 — Eliminar publicación propia del foro", () => {
  it("caso exitoso: elimina el tema propio tras confirmar y vuelve al listado del foro", async () => {
    const usuario = seedUsuario("Ana Torres");
    store.setSessionUserId(usuario.id);
    const tema = seedTema(usuario.id, usuario.name);
    mockParamsRef.id = tema.id;
    const user = userEvent.setup();
    render(<TemaForoPage />);

    await user.click(await screen.findByTestId("btn-eliminar-tema"));
    await user.click(screen.getByTestId("btn-confirmar"));

    expect(mockPush).toHaveBeenCalledWith("/es/foro");
    expect(store.getTemasForo().some((t) => t.id === tema.id)).toBe(false);
  });

  it("caso exitoso: elimina un comentario propio de la conversación", async () => {
    const usuario = seedUsuario("Ana Torres");
    store.setSessionUserId(usuario.id);
    const tema = seedTema(usuario.id, usuario.name);
    store.crearComentarioForo({ temaId: tema.id, userId: usuario.id, autor: usuario.name, contenido: "Mi comentario" });
    mockParamsRef.id = tema.id;
    const user = userEvent.setup();
    render(<TemaForoPage />);

    await user.click(await screen.findByTestId("btn-eliminar-comentario"));
    await user.click(screen.getByTestId("btn-confirmar"));

    expect(screen.queryByTestId("item-comentario")).not.toBeInTheDocument();
    expect(store.getComentariosForo(tema.id)).toHaveLength(0);
  });

  it("caso que falla: no se puede eliminar contenido de otro usuario", async () => {
    const autor = seedUsuario("Julián Ríos");
    const tema = seedTema(autor.id, autor.name);
    store.crearComentarioForo({ temaId: tema.id, userId: autor.id, autor: autor.name, contenido: "Comentario ajeno" });
    const otraPersona = seedUsuario("Ana Torres");
    store.setSessionUserId(otraPersona.id);
    mockParamsRef.id = tema.id;
    render(<TemaForoPage />);

    await screen.findByTestId("item-comentario");
    expect(screen.queryByTestId("btn-eliminar-tema")).not.toBeInTheDocument();
    expect(screen.queryByTestId("btn-eliminar-comentario")).not.toBeInTheDocument();
  });
});
