import { distanciaKm } from "./distancia";
import { coordenadasApartamento } from "./ubicaciones";
import type { Apartamento } from "./storage";
import type { Zona } from "@/services/zonas";

type Traducir = (key: string) => string;


const ES_EJEMPLO = /^demo-(?:[1-9]|1\d|20)$/;

export function nombreApartamento(a: Apartamento, t: Traducir): string {
  return ES_EJEMPLO.test(a.id) ? t(`sampleName${a.id.slice(5)}`) : a.nombre;
}
export function descripcionApartamento(a: Apartamento, t: Traducir): string {
  return ES_EJEMPLO.test(a.id) ? t(`sampleDescription${a.id.slice(5)}`) : a.descripcion;
}
export function precioCOP(value: number, locale: string): string {
  return new Intl.NumberFormat(locale === "en" ? "en-US" : "es-CO", {
    style: "currency", currency: "COP", currencyDisplay: "code", maximumFractionDigits: 0,
  }).format(value);
}
export function resumenCalificaciones(opiniones: readonly { puntaje: number }[]) {
  return { count: opiniones.length, average: opiniones.length ? opiniones.reduce((sum, o) => sum + o.puntaje, 0) / opiniones.length : null };
}
export function normalizar(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}
// Old saved apartments remain compatible. Explicit links survive zone renames.
export function perteneceAZona(a: Apartamento, z: Zona): boolean {
  return a.zonaId ? a.zonaId === z.id : normalizar(a.localidad) === normalizar(z.localidad);
}
export type FiltroApartamentos = { texto: string; precio: string; habitaciones: string; area: string };
export function filtrarApartamentos(apartamentos: Apartamento[], filtro: FiltroApartamentos, t: Traducir) {
  return apartamentos.filter((a) => normalizar(`${nombreApartamento(a, t)} ${a.localidad} ${a.direccion}`).includes(normalizar(filtro.texto)) &&
    (!filtro.precio || a.precio <= Number(filtro.precio)) &&
    (!filtro.habitaciones || a.habitaciones >= Number(filtro.habitaciones)) &&
    (!filtro.area || a.area >= Number(filtro.area)));
}

export type OrdenApartamentos = "precioAsc" | "precioDesc" | "areaDesc" | "cercania";
export function ordenarApartamentos(apartamentos: Apartamento[], orden: OrdenApartamentos, zonas: Zona[], referencia?: [number, number]) {
  return [...apartamentos].sort((a, b) => {
    if (orden === "precioDesc") return b.precio - a.precio;
    if (orden === "areaDesc") return b.area - a.area;
    if (orden === "cercania" && referencia) {
      const pa = coordenadasApartamento(a, zonas), pb = coordenadasApartamento(b, zonas);
      return distanciaKm(...referencia, ...pa) - distanciaKm(...referencia, ...pb);
    }
    return a.precio - b.precio;
  });
}