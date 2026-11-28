// Las 20 localidades oficiales de Bogotá con un punto central aproximado.
// Fuente de los límites: "Localidad. Bogotá D.C." (Datos Abiertos Bogotá, ver data/fuentes.ts).
// Al crear una zona se elige una de esta lista: así no hay localidades
// inventadas, mal escritas o de otra ciudad.

export type Localidad = {
  nombre: string;
  lat: number;
  lng: number;
};

export const localidades: Localidad[] = [
  { nombre: "Usaquén", lat: 4.703, lng: -74.03 },
  { nombre: "Chapinero", lat: 4.645, lng: -74.06 },
  { nombre: "Santa Fe", lat: 4.605, lng: -74.065 },
  { nombre: "San Cristóbal", lat: 4.56, lng: -74.085 },
  { nombre: "Usme", lat: 4.5, lng: -74.11 },
  { nombre: "Tunjuelito", lat: 4.575, lng: -74.135 },
  { nombre: "Bosa", lat: 4.618, lng: -74.19 },
  { nombre: "Kennedy", lat: 4.63, lng: -74.155 },
  { nombre: "Fontibón", lat: 4.67, lng: -74.145 },
  { nombre: "Engativá", lat: 4.705, lng: -74.11 },
  { nombre: "Suba", lat: 4.74, lng: -74.085 },
  { nombre: "Barrios Unidos", lat: 4.67, lng: -74.075 },
  { nombre: "Teusaquillo", lat: 4.64, lng: -74.085 },
  { nombre: "Los Mártires", lat: 4.605, lng: -74.09 },
  { nombre: "Antonio Nariño", lat: 4.59, lng: -74.1 },
  { nombre: "Puente Aranda", lat: 4.615, lng: -74.115 },
  { nombre: "La Candelaria", lat: 4.597, lng: -74.073 },
  { nombre: "Rafael Uribe Uribe", lat: 4.575, lng: -74.115 },
  { nombre: "Ciudad Bolívar", lat: 4.55, lng: -74.15 },
  { nombre: "Sumapaz", lat: 4.15, lng: -74.25 },
];

// Rectángulo que contiene a Bogotá: un punto fuera de aquí no es válido
const LIMITES = { latMin: 3.7, latMax: 4.85, lngMin: -74.45, lngMax: -73.95 };

export function dentroDeBogota(lat: number, lng: number): boolean {
  return lat >= LIMITES.latMin && lat <= LIMITES.latMax && lng >= LIMITES.lngMin && lng <= LIMITES.lngMax;
}

export function centroLocalidad(nombre: string): [number, number] | null {
  const loc = localidades.find((l) => l.nombre === nombre);
  return loc ? [loc.lat, loc.lng] : null;
}
