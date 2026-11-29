import userEvent from "@testing-library/user-event";
import { render, screen } from "@/test-utils/render";
import { sembrarComentario, sembrarTema } from "@/test-utils/api-mock";
import ForoLista from "../ForoLista";

describe("HU42 — Consultar publicaciones del foro", () => {
  it("caso exitoso: sin iniciar sesión se ven los temas publicados", async () => {
    sembrarTema("1", "Ana Torres", { titulo: "Primer tema del foro" });
    sembrarTema("2", "Julián Ríos", { titulo: "Segundo tema del foro" });
    render(<ForoLista zonaIdInicial="" />);

    expect(await screen.findAllByTestId("item-tema-foro")).toHaveLength(2);
  });

  it("caso exitoso: cada tema muestra su autor y cuántos comentarios tiene", async () => {
    const tema = sembrarTema("1", "Ana Torres");
    sembrarComentario(tema.id, "2", "Julián Ríos");
    sembrarComentario(tema.id, "3", "Laura Gómez");
    render(<ForoLista zonaIdInicial="" />);

    const item = await screen.findByTestId("item-tema-foro");
    expect(item).toHaveTextContent("Publicado por Ana Torres");
    expect(await screen.findByText("2 comentarios")).toBeInTheDocument();
  });

  it("caso exitoso: filtrar por zona muestra solo los temas de esa zona", async () => {
    sembrarTema("1", "Ana Torres", {
      zonaId: 2,
      zonaNombre: "La Candelaria",
      titulo: "Tema sobre La Candelaria",
    });
    sembrarTema("1", "Ana Torres", { zonaId: null, zonaNombre: null, titulo: "Tema general" });
    const user = userEvent.setup();
    render(<ForoLista zonaIdInicial="" />);

    await screen.findAllByTestId("item-tema-foro");
    await user.selectOptions(screen.getByTestId("filtro-zona-foro"), "2");

    expect(screen.getAllByTestId("item-tema-foro")).toHaveLength(1);
    expect(screen.getByText("Tema sobre La Candelaria")).toBeInTheDocument();
  });

  it("caso exitoso: la búsqueda por palabra clave filtra por título y contenido", async () => {
    sembrarTema("1", "Ana Torres", { titulo: "Transporte en Chapinero" });
    sembrarTema("1", "Ana Torres", { titulo: "Parques cerca", contenido: "Busco zonas con parques y ciclorrutas." });
    const user = userEvent.setup();
    render(<ForoLista zonaIdInicial="" />);

    await screen.findAllByTestId("item-tema-foro");
    await user.type(screen.getByTestId("buscar-tema-foro"), "parques");

    expect(screen.getAllByTestId("item-tema-foro")).toHaveLength(1);
  });

  it("caso que falla: un filtro de zona sin temas muestra el estado vacío", async () => {
    sembrarTema("1", "Ana Torres");
    render(<ForoLista zonaIdInicial="zona-que-no-existe" />);

    expect(await screen.findByTestId("foro-vacio")).toBeInTheDocument();
  });

  it("caso que falla: si el back no responde muestra el error en vez de un foro vacío", async () => {
    (global.fetch as jest.Mock).mockRejectedValueOnce(new Error("sin conexión"));
    render(<ForoLista zonaIdInicial="" />);

    expect(await screen.findByTestId("foro-error")).toBeInTheDocument();
    expect(screen.queryByTestId("foro-vacio")).not.toBeInTheDocument();
  });
});
