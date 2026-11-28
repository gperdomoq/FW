import type { Apartamento, Opinion } from "./storage";
import type { Zona } from "@/services/zonas";
export type ContenidoComparacion = { tipo: "apartamentos"; apartamentos: Apartamento[]; opiniones: Opinion[] } | { tipo: "zonas"; zonas: Zona[] };
export type ComparacionGuardada = { id: string; userId: string; fecha: string; contenido: ContenidoComparacion };
const KEY = "convive:comparaciones";
export function getComparaciones(): ComparacionGuardada[] {
  if (typeof window === "undefined") return [];
  return JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
}
export function guardarComparacion(userId: string, contenido: ContenidoComparacion) {
  const entries = contenido.tipo === "zonas" ? contenido.zonas : contenido.apartamentos;
  if (!userId || entries.length < 2 || entries.length > 3 || new Set(entries.map(e => e.id)).size !== entries.length) throw new Error("Comparación inválida");
  const snapshot: ComparacionGuardada = { id: crypto.randomUUID(), userId, fecha: new Date().toISOString(), contenido };
  window.localStorage.setItem(KEY, JSON.stringify([...getComparaciones(), snapshot]));
  window.dispatchEvent(new Event("convive:vivienda"));
}
export function eliminarComparacion(id: string, userId: string) {
  window.localStorage.setItem(KEY, JSON.stringify(getComparaciones().filter(c => !(c.id === id && c.userId === userId))));
  window.dispatchEvent(new Event("convive:vivienda"));
}
