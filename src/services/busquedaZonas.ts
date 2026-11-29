// Búsqueda de zonas (R06). El filtrado lo hace el back, aquí solo se arman los parámetros y se mapea la
// respuesta al tipo Zona.
import { pedir, query } from "@/lib/api";
import { FILTROS_INDICADOR, type CriteriosBusquedaZonas, type FiltroIndicador } from "@/lib/busquedaZonas";
import { aZona, type Zona, type ZonaApi } from "@/services/zonas";

// "transporte" se manda como "minTransporte"
function paramMinimo(filtro: FiltroIndicador): string {
  return `min${filtro.charAt(0).toUpperCase()}${filtro.slice(1)}`;
}

function numero(valor: string): number | undefined {
  return valor === "" || Number.isNaN(Number(valor)) ? undefined : Number(valor);
}

// HU29, HU30 y HU31
export async function buscarZonas(criterios: CriteriosBusquedaZonas): Promise<Zona[]> {
  const params: Record<string, string | number | undefined> = {
    busqueda: criterios.texto,
    localidad: criterios.localidad,
    estrato: numero(criterios.estrato),
    precioMax: criterios.precioMax ?? undefined,
  };
  for (const filtro of FILTROS_INDICADOR) {
    params[paramMinimo(filtro)] = numero(criterios.minimos[filtro]);
  }

  const zonas = await pedir<ZonaApi[]>(`/zonas${query(params)}`);
  return zonas.map(aZona);
}
