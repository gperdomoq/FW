import { viviendaApi } from "@/services/vivienda";
import type { Apartamento, Opinion } from "./storage";
import type { Zona } from "@/services/zonas";
export type ContenidoComparacion = { tipo: "apartamentos"; apartamentos: Apartamento[]; opiniones: Opinion[] } | { tipo: "zonas"; zonas: Zona[] };
export type ComparacionGuardada = { id: string; userId: string; fecha: string; contenido: ContenidoComparacion };

export function getComparaciones() {
  return viviendaApi<ComparacionGuardada[]>("/comparaciones");
}
export function guardarComparacion(contenido: ContenidoComparacion) {
  const elementos = contenido.tipo === "zonas" ? contenido.zonas : contenido.apartamentos;
  return viviendaApi<ComparacionGuardada>("/comparaciones", "POST", {
    tipo: contenido.tipo, ids: elementos.map(item => Number(item.id)),
  });
}
export function eliminarComparacion(id: string) {
  return viviendaApi<void>("/comparaciones/" + id, "DELETE");
}
