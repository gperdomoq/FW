// Busca direcciones o lugares de Bogotá con Nominatim (el buscador gratuito de OpenStreetMap,
// el mismo mapa que ya usamos). Solo devuelve resultados dentro de Bogotá.

export type Lugar = {
  nombre: string;
  lat: number;
  lng: number;
};

type ResultadoNominatim = {
  display_name: string;
  lat: string;
  lon: string;
};

const API_URL = "https://nominatim.openstreetmap.org/search";
// rectángulo de Bogotá: oeste, norte, este, sur
const VIEWBOX = "-74.45,4.85,-73.95,3.7";

export async function buscarLugar(texto: string): Promise<Lugar[]> {
  const params = new URLSearchParams({
    q: texto,
    format: "json",
    limit: "5",
    countrycodes: "co",
    viewbox: VIEWBOX,
    bounded: "1", // no devuelve nada fuera del rectángulo
  });
  const response = await fetch(`${API_URL}?${params.toString()}`);
  if (!response.ok) {
    throw new Error("No se pudo buscar el lugar");
  }
  const data = (await response.json()) as ResultadoNominatim[];
  return data.map((r) => ({
    // el nombre completo es muy largo: se dejan las dos primeras partes
    nombre: r.display_name.split(",").slice(0, 2).join(","),
    lat: Number(r.lat),
    lng: Number(r.lon),
  }));
}
