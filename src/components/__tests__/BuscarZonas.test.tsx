import userEvent from "@testing-library/user-event";
import { render, screen } from "@/test-utils/render";
import { mockPush } from "@/test-utils/navigation";
import BuscarZonas from "../BuscarZonas";
import { MINIMOS_VACIOS, type CriteriosBusquedaZonas } from "@/lib/busquedaZonas";

const CRITERIOS_VACIOS: CriteriosBusquedaZonas = {
  texto: "",
  localidad: "",
  estrato: "",
  precioMax: null,
  minimos: MINIMOS_VACIOS,
  orden: "relevancia",
};

describe("HU30 — Autocompletar búsqueda de zonas", () => {
  it("caso exitoso: escribir muestra sugerencias de zonas que coinciden", async () => {
    const user = userEvent.setup();
    render(<BuscarZonas criterios={CRITERIOS_VACIOS} />);

    await user.type(screen.getByTestId("input-buscar-zonas"), "Chapin");

    const sugerencias = await screen.findAllByTestId("sugerencia-zona");
    expect(sugerencias.length).toBeGreaterThan(0);
    expect(sugerencias[0]).toHaveTextContent("Chapinero");
  });

  it("caso exitoso: elegir una sugerencia busca esa zona de inmediato", async () => {
    const user = userEvent.setup();
    render(<BuscarZonas criterios={CRITERIOS_VACIOS} />);

    await user.type(screen.getByTestId("input-buscar-zonas"), "Chapin");
    const sugerencia = await screen.findByTestId("sugerencia-zona");
    await user.click(sugerencia);

    expect(mockPush).toHaveBeenCalledWith("/es/zonas?search=Chapinero");
  });

  it("caso que falla: un texto sin ninguna coincidencia no muestra sugerencias", async () => {
    const user = userEvent.setup();
    render(<BuscarZonas criterios={CRITERIOS_VACIOS} />);

    await user.type(screen.getByTestId("input-buscar-zonas"), "zona-que-no-existe-en-ningun-lado");

    expect(screen.queryByTestId("sugerencias-zonas")).not.toBeInTheDocument();
  });
});
