// Búsqueda de zonas en el mapa (R07). El filtrado y la distancia los hace el
// back en GET /mapa/zonas; aquí solo se arman los parámetros y se mapea
// la respuesta al tipo Zona que usan las pantallas.
import { pedir, query } from "@/lib/api";
import type { FiltroIndicador } from "@/lib/busquedaZonas";
import type { Lugar } from "@/services/lugares";
import type { Zona } from "@/services/zonas";

export type FiltrosMapa = {
  estrato: string;
  precioMax: string;
  minimos: Record<FiltroIndicador, string>;
  lugar: Lugar | null;
  radioKm: string;
};

export type ZonaConDistancia = Zona & { distanciaKm: number | null };

// Lo que devuelve el back: ids numéricos y null donde el front usa undefined
type ZonaMapaApi = {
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
  distanciaKm: number | null;
};

function sinNull<T>(valor: T | null): T | undefined {
  return valor ?? undefined;
}

function mapearZona(z: ZonaMapaApi): ZonaConDistancia {
  return {
    id: String(z.id),
    nombre: z.nombre,
    localidad: z.localidad,
    estrato: z.estrato,
    precioPromedio: z.precioPromedio,
    descripcion: z.descripcion,
    // TODO: el back todavía no da el promedio de calificaciones ni los me gusta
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
    distanciaKm: z.distanciaKm,
  };
}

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
  return zonas.map(mapearZona);
}
