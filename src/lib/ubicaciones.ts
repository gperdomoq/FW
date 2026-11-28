import type { Apartamento } from "@/lib/storage";
import type { Zona } from "@/services/zonas";

// Approximate centers for the sample listings and fallback for manually entered addresses.
export const coordenadasZonas: Record<string, [number, number]> = {
  chapinero: [4.632, -74.063],
  teusaquillo: [4.641, -74.077],
  "la candelaria": [4.597, -74.069],
  "usaquén": [4.695, -74.03],
  suba: [4.741, -74.084],
};

export function coordenadasApartamento(apartamento: Apartamento, zonas: readonly Zona[] = []): [number, number] {
  if (typeof apartamento.lat === "number" && typeof apartamento.lng === "number") return [apartamento.lat, apartamento.lng];
  const zona = zonas.find(z => z.id === apartamento.zonaId);
  if (zona) return coordenadasZona(zona);
  return coordenadasZonas[apartamento.localidad.toLocaleLowerCase("es-CO").trim()] ?? [4.625, -74.075];
}

export function coordenadasZona(zona: { nombre: string; localidad: string; lat?: number; lng?: number }): [number, number] {
  if (Number.isFinite(zona.lat) && Number.isFinite(zona.lng)) return [zona.lat!, zona.lng!];
  return coordenadasZonas[zona.nombre.toLowerCase().trim()] ?? coordenadasZonas[zona.localidad.toLowerCase().trim()] ?? [4.625, -74.075];
}
