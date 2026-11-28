jest.mock("@/components/MapaUbicaciones", () => ({
  __esModule: true,
  default: () => <div data-cy="mapa-mock" />,
}));

import { render, screen } from "@/test-utils/render";
import ListaZonas from "../ListaZonas";
import { MINIMOS_VACIOS, type CriteriosBusquedaZonas } from "@/lib/busquedaZonas";

const CRITERIOS_VACIOS: CriteriosBusquedaZonas = {
  texto: "",
  localidad: "",
  estrato: "",
  precioMax: null,
  minimos: MINIMOS_VACIOS,
  orden: "relevancia",
};

describe("HU31 — Ver resultados de búsqueda de zonas", () => {
  it("caso exitoso: muestra el total y las zonas que coinciden con la búsqueda", async () => {
    render(<ListaZonas locale="es" criterios={{ ...CRITERIOS_VACIOS, texto: "chapinero" }} />);

    expect(await screen.findByText("Chapinero")).toBeInTheDocument();
    expect(screen.queryByText("Teusaquillo")).not.toBeInTheDocument();
    expect(screen.queryByTestId("zonas-vacio")).not.toBeInTheDocument();
  });

  it("caso exitoso: sin ningún filtro se listan todas las zonas disponibles", async () => {
    render(<ListaZonas locale="es" criterios={CRITERIOS_VACIOS} />);

    expect(await screen.findByText("Chapinero")).toBeInTheDocument();
    expect(screen.getByText("La Candelaria")).toBeInTheDocument();
    expect(screen.getByText("Teusaquillo")).toBeInTheDocument();
  });

  it("caso que falla: una búsqueda sin coincidencias muestra el mensaje de vacío", async () => {
    render(<ListaZonas locale="es" criterios={{ ...CRITERIOS_VACIOS, texto: "zona-que-no-existe" }} />);

    expect(await screen.findByTestId("zonas-vacio")).toBeInTheDocument();
  });
});
