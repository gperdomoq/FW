// Zonas (R04). Todo sale de la API: la lista y el detalle son públicos y
// crear, editar y borrar piden el token de un administrador.
import { ApiError, pedir } from "@/lib/api";

export type Zona = {
  id: string;
  nombre: string;
  localidad: string;
  precioPromedio: number;
  puntaje: number;
  likes: number;
  descripcion: string;
  estrato: number;
  lat?: number;
  lng?: number;
  // indicadores de 0 a 100 (en contaminacion, más alto = peor)
  transporte?: number;
  contaminacion?: number;
  servicios?: number;
  distanciaUniversidad?: number;
  seguridad?: number;
  ocio?: number;
  actualizadoEn?: string; // fecha ISO de la última actualización de datos
  imagen?: string; // foto de referencia en /public (ilustrativa)
};

export type NuevaZona = Omit<Zona, "id" | "likes">;

// Lo que manda el back: ids numéricos y null en lo opcional
export type ZonaApi = {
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

export function aZona(z: ZonaApi): Zona {
  return {
    id: String(z.id),
    nombre: z.nombre,
    localidad: z.localidad,
    estrato: z.estrato,
    precioPromedio: z.precioPromedio,
    descripcion: z.descripcion,
    // el back todavía no da el promedio de calificaciones ni los me gusta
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

// Los campos que acepta el back. Manda uno de más y responde 400,
// porque el ValidationPipe rechaza lo que no está en el DTO.
const CAMPOS = [
  "nombre",
  "localidad",
  "estrato",
  "precioPromedio",
  "descripcion",
  "lat",
  "lng",
  "imagen",
  "transporte",
  "contaminacion",
  "servicios",
  "distanciaUniversidad",
  "seguridad",
  "ocio",
] as const;

function cuerpo(zona: Partial<Zona>): Record<string, unknown> {
  const datos: Record<string, unknown> = {};
  for (const campo of CAMPOS) {
    if (zona[campo] !== undefined) datos[campo] = zona[campo];
  }
  return datos;
}

// Traduce el error de la API a la llave que muestran los formularios
function comoLlave(error: unknown): unknown {
  if (error instanceof ApiError) {
    if (error.status === 409) return new Error("nombreDuplicado");
    if (error.status === 404) return new Error("noExiste");
  }
  return error;
}

// HU16: la lista es pública
export async function getZonas(): Promise<Zona[]> {
  const zonas = await pedir<ZonaApi[]>("/zonas");
  return zonas.map(aZona);
}

// HU16: el detalle. null si no existe, para que la página avise
export async function getZona(id: string): Promise<Zona | null> {
  try {
    return aZona(await pedir<ZonaApi>(`/zonas/${id}`));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

// HU17: solo administradores
export async function createZona(data: NuevaZona): Promise<Zona> {
  try {
    const creada = await pedir<ZonaApi>("/zonas", {
      method: "POST",
      body: JSON.stringify(cuerpo(data)),
    });
    return aZona(creada);
  } catch (error) {
    throw comoLlave(error);
  }
}

// HU18: el back reemplaza la zona completa, así que primero se lee
// la que está guardada y encima van los cambios.
export async function updateZona(id: string, cambios: Partial<NuevaZona>): Promise<Zona> {
  const actual = await getZona(id);
  if (actual === null) throw new Error("noExiste");

  try {
    const guardada = await pedir<ZonaApi>(`/zonas/${id}`, {
      method: "PUT",
      body: JSON.stringify(cuerpo({ ...actual, ...cambios })),
    });
    return aZona(guardada);
  } catch (error) {
    throw comoLlave(error);
  }
}

// HU19: solo administradores. El back responde 204
export async function deleteZona(id: string): Promise<void> {
  try {
    await pedir<void>(`/zonas/${id}`, { method: "DELETE" });
  } catch (error) {
    throw comoLlave(error);
  }
}
