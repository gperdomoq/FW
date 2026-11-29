// Búsqueda de zonas en el mapa (R07). El filtrado y la distancia los hace el
// back en GET /mapa/zonas; aquí solo se arman los parámetros y se mapea.
import { pedir, query } from "@/lib/api";
import type { FiltroIndicador } from "@/lib/busquedaZonas";
import type { Lugar } from "@/services/lugares";
import { aZona, type Zona, type ZonaApi } from "@/services/zonas";

export type FiltrosMapa = {
  estrato: string;
  precioMax: string;
  minimos: Record<FiltroIndicador, string>;
  lugar: Lugar | null;
  radioKm: string;
};

export type ZonaConDistancia = Zona & { distanciaKm: number | null };

// La misma zona de siempre, más la distancia al lugar elegido
type ZonaMapaApi = ZonaApi & { distanciaKm: number | null };

// "transporte" se manda como "minTransporte", igual que en la URL del back
function paramMinimo(filtro: FiltroIndicador): string {
  return `min${filtro.charAt(0).toUpperCase()}${filtro.slice(1)}`;
}

function numero(valor: string): number | undefined {
  return valor === "" || Number.isNaN(Number(valor)) ? undefined : Number(valor);
}

export async function buscarZonasMapa(
  filtros: FiltrosMapa,
): Promise<ZonaConDistancia[]> {
  const params: Record<string, string | number | undefined> = {
    estrato: numero(filtros.estrato),
    precioMax: numero(filtros.precioMax),
  };
  for (const [filtro, valor] of Object.entries(filtros.minimos)) {
    params[paramMinimo(filtro as FiltroIndicador)] = numero(valor);
  }
  if (filtros.lugar) {
    params.lat = filtros.lugar.lat;
    params.lng = filtros.lugar.lng;
    params.radioKm = numero(filtros.radioKm);
  }

  const zonas = await pedir<ZonaMapaApi[]>(`/mapa/zonas${query(params)}`);
  return zonas.map((z) => ({ ...aZona(z), distanciaKm: z.distanciaKm }));
}
