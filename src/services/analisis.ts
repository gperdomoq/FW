// Análisis de conveniencia guardados por usuario (HU28).
// Mientras no haya back se guardan en localStorage.
import type { ResultadoZona } from "@/lib/analisis";

export type AnalisisGuardado = {
  id: string;
  fecha: string; // ISO
  zonaId: string;
  nombre: string;
  total: number;
  nivel: ResultadoZona["nivel"];
};

const clave = (userId: string) => `convive:analisis:${userId}`;

function leer(userId: string): AnalisisGuardado[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(clave(userId));
  return raw ? (JSON.parse(raw) as AnalisisGuardado[]) : [];
}

// más recientes primero
export async function getAnalisisPrevios(userId: string): Promise<AnalisisGuardado[]> {
  return leer(userId).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

// último puntaje guardado de cada zona, para comparar con el nuevo
export function ultimoPorZona(analisis: AnalisisGuardado[]): Record<string, number> {
  const ultimos: Record<string, number> = {};
  for (const a of [...analisis].sort((x, y) => x.fecha.localeCompare(y.fecha))) {
    ultimos[a.zonaId] = a.total;
  }
  return ultimos;
}

export function guardarAnalisis(userId: string, resultados: ResultadoZona[]): void {
  const fecha = new Date().toISOString();
  const nuevos: AnalisisGuardado[] = resultados.map((r, i) => ({
    id: `${Date.now()}-${i}`,
    fecha,
    zonaId: r.zonaId,
    nombre: r.nombre,
    total: r.total,
    nivel: r.nivel,
  }));
  window.localStorage.setItem(clave(userId), JSON.stringify([...leer(userId), ...nuevos]));
}
