import { pedir, query } from "@/lib/api";
import type { Apartamento, Opinion, ZonaOpinion } from "@/lib/storage";
import type { FiltroApartamentos } from "@/lib/vivienda";
import type { Zona } from "./zonas";

export async function viviendaApi<T>(ruta: string, method = "GET", body?: unknown): Promise<T> {
  const data = await pedir<T>(ruta, { method, body: JSON.stringify(body) });
  if (method !== "GET") window.dispatchEvent(new Event("convive:vivienda"));
  return data;
}

export function getApartamentos(filtros?: FiltroApartamentos) {
  return viviendaApi<Apartamento[]>("/apartamentos" + query(filtros ?? {}));
}

export function saveApartamento(data: Omit<Apartamento, "id" | "ownerId">, id?: string) {
  const body = { ...data, zonaId: data.zonaId ? Number(data.zonaId) : undefined };
  return viviendaApi<Apartamento>(id ? "/apartamentos/" + id : "/apartamentos", id ? "PUT" : "POST", body);
}

export const deleteApartamento = (id: string) => viviendaApi<void>("/apartamentos/" + id, "DELETE");
export const getReviews = () => viviendaApi<(Opinion | ZonaOpinion)[]>("/calificaciones");
export const getOpiniones = async () => (await getReviews()).filter((o): o is Opinion => "apartamentoId" in o);
export const getZonaOpiniones = async () => (await getReviews()).filter((o): o is ZonaOpinion => "zonaId" in o);

export async function getZonasVivienda(): Promise<Zona[]> {
  const zonas = await viviendaApi<(Omit<Zona, "id"> & { id: number })[]>("/zonas");
  return zonas.map(z => ({ ...z, id: String(z.id), lat: z.lat ?? undefined, lng: z.lng ?? undefined }));
}
