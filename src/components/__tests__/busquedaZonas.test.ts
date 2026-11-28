import { filtrarZonas, MINIMOS_VACIOS, type CriteriosBusquedaZonas } from "@/lib/busquedaZonas";
import type { Zona } from "@/services/zonas";

function zona(overrides: Partial<Zona> & Pick<Zona, "id" | "nombre" | "localidad">): Zona {
  return {
    precioPromedio: 1000000,
    puntaje: 4,
    likes: 10,
    descripcion: "",
    estrato: 3,
    ...overrides,
  };
}

const CRITERIOS_VACIOS: CriteriosBusquedaZonas = {
  texto: "",
  localidad: "",
  estrato: "",
  precioMax: null,
  minimos: MINIMOS_VACIOS,
  orden: "relevancia",
};

const ZONAS = [
  zona({ id: "1", nombre: "Chapinero", localidad: "Chapinero", precioPromedio: 1800000 }),
  zona({ id: "2", nombre: "La Candelaria", localidad: "La Candelaria", precioPromedio: 1000000 }),
  zona({ id: "3", nombre: "Teusaquillo", localidad: "Teusaquillo", precioPromedio: 1500000 }),
];

describe("HU29 — Buscar zona por nombre o dirección", () => {
  it("caso exitoso: el texto busca por nombre sin importar mayúsculas", () => {
    const resultado = filtrarZonas(ZONAS, { ...CRITERIOS_VACIOS, texto: "chapinero" });
    expect(resultado.map((z) => z.id)).toEqual(["1"]);
  });

  it("caso exitoso: el filtro de localidad solo deja esa localidad", () => {
    const resultado = filtrarZonas(ZONAS, { ...CRITERIOS_VACIOS, localidad: "Teusaquillo" });
    expect(resultado.map((z) => z.id)).toEqual(["3"]);
  });

  it("caso que falla: una búsqueda sin coincidencias devuelve una lista vacía", () => {
    const resultado = filtrarZonas(ZONAS, { ...CRITERIOS_VACIOS, texto: "zona-que-no-existe" });
    expect(resultado).toHaveLength(0);
  });
});
