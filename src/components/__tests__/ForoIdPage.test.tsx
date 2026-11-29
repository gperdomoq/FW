import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@/test-utils/render";
import { mockPush, mockReplace, mockBack } from "@/test-utils/navigation";
import { estadoApiMock, sembrarComentario, sembrarTema } from "@/test-utils/api-mock";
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
  return store.createUser({ name: nombre, email: `${nombre.toLowerCase().replace(/\s/g, "")}@example.com`, password: "claveSegura123" });
}

function seedTema(userId: string, autor: string) {
  return sembrarTema(userId, autor, {
    titulo: "Tema de prueba para comentarios",
    contenido: "Contenido inicial del tema de prueba.",
  });
}

describe("HU40 — Comentar publicación del foro", () => {
  it("caso exitoso: publica un comentario y aparece en la conversación", async () => {
    const usuario = seedUsuario("Ana Torres");
    store.setSessionUserId(usuario.id);
    const tema = seedTema(usuario.id, usuario.name);
    mockParamsRef.id = String(tema.id);
    const user = userEvent.setup();
    render(<TemaForoPage />);

    await user.type(await screen.findByTestId("input-nuevo-comentario"), "Yo viví ahí y me encantó.");
    await user.click(screen.getByTestId("submit-comentario"));

    expect(await screen.findByTestId("item-comentario")).toHaveTextContent("Yo viví ahí y me encantó.");
    expect(estadoApiMock.comentariosDe(tema.id)).toHaveLength(1);
  });

  it("caso exitoso: muestra el autor del tema y de los comentarios", async () => {
    const autor = seedUsuario("Julián Ríos");
    const tema = seedTema(autor.id, autor.name);
    sembrarComentario(tema.id, "otra", "Laura Gómez");
    mockParamsRef.id = String(tema.id);
    render(<TemaForoPage />);

    expect(await screen.findByText(/Publicado por Julián Ríos/)).toBeInTheDocument();
    expect(await screen.findByTestId("item-comentario")).toHaveTextContent("Laura Gómez");
  });

  it("caso que falla: sin sesión iniciada no se puede comentar", async () => {
    const autor = seedUsuario("Ana Torres");
    const tema = seedTema(autor.id, autor.name);
    mockParamsRef.id = String(tema.id);
    render(<TemaForoPage />);

    expect(await screen.findByText("Inicia sesión para comentar en este tema.")).toBeInTheDocument();
    expect(screen.queryByTestId("input-nuevo-comentario")).not.toBeInTheDocument();
  });

  it("caso que falla: un comentario vacío no se publica", async () => {
    const usuario = seedUsuario("Ana Torres");
    store.setSessionUserId(usuario.id);
    const tema = seedTema(usuario.id, usuario.name);
    mockParamsRef.id = String(tema.id);
    const user = userEvent.setup();
    render(<TemaForoPage />);

    await screen.findByTestId("input-nuevo-comentario");
    await user.click(screen.getByTestId("submit-comentario"));

    expect(estadoApiMock.comentariosDe(tema.id)).toHaveLength(0);
    expect(screen.queryByTestId("item-comentario")).not.toBeInTheDocument();
  });

  it("caso que falla: un tema que no existe muestra el mensaje correspondiente", async () => {
    mockParamsRef.id = "9999";
    render(<TemaForoPage />);

    expect(await screen.findByText(/no existe/i)).toBeInTheDocument();
  });
});

describe("HU41 — Eliminar publicación propia del foro", () => {
  it("caso exitoso: elimina el tema propio tras confirmar y vuelve al listado del foro", async () => {
    const usuario = seedUsuario("Ana Torres");
    store.setSessionUserId(usuario.id);
    const tema = seedTema(usuario.id, usuario.name);
    mockParamsRef.id = String(tema.id);
    const user = userEvent.setup();
    render(<TemaForoPage />);

    await user.click(await screen.findByTestId("btn-eliminar-tema"));
    await user.click(screen.getByTestId("btn-confirmar"));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/es/foro"));
    expect(estadoApiMock.temas().some((t) => t.id === tema.id)).toBe(false);
  });

  it("caso exitoso: elimina un comentario propio de la conversación", async () => {
    const usuario = seedUsuario("Ana Torres");
    store.setSessionUserId(usuario.id);
    const tema = seedTema(usuario.id, usuario.name);
    sembrarComentario(tema.id, usuario.id, usuario.name, "Mi comentario");
    mockParamsRef.id = String(tema.id);
    const user = userEvent.setup();
    render(<TemaForoPage />);

    await user.click(await screen.findByTestId("btn-eliminar-comentario"));
    await user.click(screen.getByTestId("btn-confirmar"));

    await waitFor(() => expect(screen.queryByTestId("item-comentario")).not.toBeInTheDocument());
    expect(estadoApiMock.comentariosDe(tema.id)).toHaveLength(0);
  });

  it("caso que falla: no se puede eliminar contenido de otro usuario", async () => {
    const autor = seedUsuario("Julián Ríos");
    const tema = seedTema(autor.id, autor.name);
    sembrarComentario(tema.id, autor.id, autor.name, "Comentario ajeno");
    const otraPersona = seedUsuario("Ana Torres");
    store.setSessionUserId(otraPersona.id);
    mockParamsRef.id = String(tema.id);
    render(<TemaForoPage />);

    await screen.findByTestId("item-comentario");
    expect(screen.queryByTestId("btn-eliminar-tema")).not.toBeInTheDocument();
    expect(screen.queryByTestId("btn-eliminar-comentario")).not.toBeInTheDocument();
  });

  it("caso que falla: si el back rechaza el borrado (403) avisa y el tema sigue ahí", async () => {
    const usuario = seedUsuario("Ana Torres");
    store.setSessionUserId(usuario.id);
    const tema = seedTema(usuario.id, usuario.name);
    mockParamsRef.id = String(tema.id);
    const user = userEvent.setup();
    render(<TemaForoPage />);
    await screen.findByTestId("btn-eliminar-tema");
    // el back responde 403 al borrado (p. ej. el tema cambió de dueño)
    const original = (global.fetch as jest.Mock).getMockImplementation()!;
    (global.fetch as jest.Mock).mockImplementation((url: string, init?: RequestInit) =>
      init?.method === "DELETE"
        ? Promise.resolve({ ok: false, status: 403, json: async () => ({ message: "Forbidden" }), text: async () => "" })
        : original(url, init),
    );

    await user.click(await screen.findByTestId("btn-eliminar-tema"));
    await user.click(screen.getByTestId("btn-confirmar"));

    expect(await screen.findByTestId("error-accion-foro")).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
    expect(estadoApiMock.temas()).toHaveLength(1);
  });
});
