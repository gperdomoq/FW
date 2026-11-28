import userEvent from "@testing-library/user-event";
import { render, screen } from "@/test-utils/render";
import ForoLista from "../ForoLista";
import * as store from "@/lib/storage";
import { temasForoSeed } from "@/data/foro";

function seedUsuario() {
  return store.createUser({ name: "Ana Torres", email: "ana@example.com", password: "claveSegura123" });
}

describe("HU42 — Consultar publicaciones del foro", () => {
  it("caso exitoso: sin temas propios ya se ven los temas de ejemplo del foro", async () => {
    render(<ForoLista zonaIdInicial="" />);

    expect(await screen.findAllByTestId("item-tema-foro")).toHaveLength(temasForoSeed.length);
  });

  it("caso exitoso: filtrar por zona muestra solo los temas de esa zona", async () => {
    const usuario = seedUsuario();
    store.crearTemaForo({
      userId: usuario.id,
      autor: usuario.name,
      zonaId: "2",
      zonaNombre: "La Candelaria",
      titulo: "Tema sobre La Candelaria",
      contenido: "Contenido sobre La Candelaria y sus alrededores.",
    });
    store.crearTemaForo({
      userId: usuario.id,
      autor: usuario.name,
      titulo: "Tema general",
      contenido: "Un tema sin ninguna zona asociada.",
    });
    const user = userEvent.setup();
    render(<ForoLista zonaIdInicial="" />);

    await screen.findAllByTestId("item-tema-foro");
    await user.selectOptions(screen.getByTestId("filtro-zona-foro"), "2");

    expect(screen.getAllByTestId("item-tema-foro")).toHaveLength(1);
    expect(screen.getByText("Tema sobre La Candelaria")).toBeInTheDocument();
  });

  it("caso que falla: un filtro de zona sin temas muestra el estado vacío", async () => {
    render(<ForoLista zonaIdInicial="zona-que-no-existe" />);
    expect(await screen.findByTestId("foro-vacio")).toBeInTheDocument();
  });
});
