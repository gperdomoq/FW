// Búsqueda de zonas por entrada (R06): función pura que recibe las zonas y
// los criterios (texto, localidad, precio máximo, orden) y devuelve el
// resultado.
import type { Zona } from "@/services/zonas";

export type OrdenZonas = "relevancia" | "precioAsc" | "precioDesc" | "puntaje" | "likes";

const ORDENES: OrdenZonas[] = ["relevancia", "precioAsc", "precioDesc", "puntaje", "likes"];

export type FiltroIndicador = "transporte" | "seguridad" | "calidadAire" | "servicios" | "ocio";

export const FILTROS_INDICADOR: FiltroIndicador[] = [
  "transporte",
  "seguridad",
  "calidadAire",
  "servicios",
  "ocio",
];

export type CriteriosBusquedaZonas = {
  texto: string;
  localidad: string;
  estrato: string;
  precioMax: number | null;
  minimos: Record<FiltroIndicador, string>;
  orden: OrdenZonas;
};

export const MINIMOS_VACIOS: Record<FiltroIndicador, string> = {
  transporte: "",
  seguridad: "",
  calidadAire: "",
  servicios: "",
  ocio: "",
};

export function valorIndicador(zona: Zona, filtro: FiltroIndicador): number {
  if (filtro === "calidadAire") return zona.contaminacion === undefined ? 0 : 100 - zona.contaminacion;
  return zona[filtro] ?? 0;
}

type QueryParams = { [key: string]: string | string[] | undefined };

function comoTexto(valor: string | string[] | undefined): string {
  return typeof valor === "string" ? valor : "";
}

// nombres de los parámetros de la URL para cada mínimo, ej. "minSeguridad"
function paramMinimo(filtro: FiltroIndicador): string {
  return `min${filtro.charAt(0).toUpperCase()}${filtro.slice(1)}`;
}

// lee los criterios desde los query params de la URL
export function criteriosDesdeQuery(query: QueryParams): CriteriosBusquedaZonas {
  const precioMaxRaw = Number(comoTexto(query.precioMax));
  const ordenRaw = comoTexto(query.orden) as OrdenZonas;
  const estratoRaw = comoTexto(query.estrato);

  const minimos = { ...MINIMOS_VACIOS };
  for (const f of FILTROS_INDICADOR) {
    const valor = comoTexto(query[paramMinimo(f)]);
    if (valor === "60" || valor === "80") minimos[f] = valor;
  }

  return {
    texto: comoTexto(query.search).trim().toLowerCase(),
    localidad: comoTexto(query.localidad),
    estrato: ["1", "2", "3", "4", "5", "6"].includes(estratoRaw) ? estratoRaw : "",
    precioMax: Number.isFinite(precioMaxRaw) && precioMaxRaw > 0 ? precioMaxRaw : null,
    minimos,
    orden: ORDENES.includes(ordenRaw) ? ordenRaw : "relevancia",
  };
}

export function hayFiltrosActivos(criterios: CriteriosBusquedaZonas): boolean {
  return (
    criterios.texto !== "" ||
    criterios.localidad !== "" ||
    criterios.estrato !== "" ||
    criterios.precioMax !== null ||
    criterios.orden !== "relevancia" ||
    FILTROS_INDICADOR.some((f) => criterios.minimos[f] !== "")
  );
}

export function filtrarZonas(zonas: Zona[], criterios: CriteriosBusquedaZonas): Zona[] {
  return zonas.filter((zona) => {
    const coincideTexto = `${zona.nombre} ${zona.localidad} ${zona.descripcion}`
      .toLowerCase()
      .includes(criterios.texto);
    const coincideLocalidad = criterios.localidad === "" || zona.localidad === criterios.localidad;
    const coincideEstrato = criterios.estrato === "" || zona.estrato === Number(criterios.estrato);
    const coincidePrecio = criterios.precioMax === null || zona.precioPromedio <= criterios.precioMax;
    const coincideMinimos = FILTROS_INDICADOR.every(
      (f) => !criterios.minimos[f] || valorIndicador(zona, f) >= Number(criterios.minimos[f]),
    );
    return coincideTexto && coincideLocalidad && coincideEstrato && coincidePrecio && coincideMinimos;
  });
}

export function ordenarZonas(zonas: Zona[], orden: OrdenZonas): Zona[] {
  const copia = [...zonas];
  switch (orden) {
    case "precioAsc":
      return copia.sort((a, b) => a.precioPromedio - b.precioPromedio);
    case "precioDesc":
      return copia.sort((a, b) => b.precioPromedio - a.precioPromedio);
    case "puntaje":
      return copia.sort((a, b) => b.puntaje - a.puntaje);
    case "likes":
      return copia.sort((a, b) => b.likes - a.likes);
    default:
      return copia;
  }
}
