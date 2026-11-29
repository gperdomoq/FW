// Búsqueda de zonas (R06). El filtrado lo hace el back, aquí solo se arman los parámetros y se mapea la 
// respuesta al tipo Zona.
import { pedir, query } from "@/lib/api";
import { FILTROS_INDICADOR, type CriteriosBusquedaZonas, type FiltroIndicador } from "@/lib/busquedaZonas";
import type { Zona } from "@/services/zonas";

// Lo que manda el back: ids numéricos y null en lo opcional
type ZonaApi = {
  id: number;
  nombre: string;
  localidad: string;
  estrato: number;
  precioPromedio: number;
  descripcion: string;
  lat: number | null;
  lng: number | null;
  imagen: string | null;
  transporte: number | null;
  contaminacion: number | null;
  servicios: number | null;
  distanciaUniversidad: number | null;
  seguridad: number | null;
  ocio: number | null;
  actualizadoEn: string;
};

function sinNull<T>(valor: T | null): T | undefined {
  return valor ?? undefined;
}

function aZona(z: ZonaApi): Zona {
  return {
    id: String(z.id),
    nombre: z.nombre,
    localidad: z.localidad,
    estrato: z.estrato,
    precioPromedio: z.precioPromedio,
    descripcion: z.descripcion,
    puntaje: 0,
    likes: 0,
    lat: sinNull(z.lat),
    lng: sinNull(z.lng),
    imagen: sinNull(z.imagen),
    transporte: sinNull(z.transporte),
    contaminacion: sinNull(z.contaminacion),
    servicios: sinNull(z.servicios),
    distanciaUniversidad: sinNull(z.distanciaUniversidad),
    seguridad: sinNull(z.seguridad),
    ocio: sinNull(z.ocio),
    actualizadoEn: z.actualizadoEn,
  };
}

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
