import { zonasMock } from "@/data/zonas";

const API_URL = "http://localhost:8080";
// Mientras no haya back, las zonas se guardan en localStorage
// (mismo enfoque que usuarios y apartamentos en lib/storage.ts).
const USE_MOCK = true;
const STORAGE_KEY = "convive:zonas";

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

// ---------- mock en localStorage ----------

function leerZonas(): Zona[] {
  // en el servidor no existe localStorage: se usan los datos de ejemplo
  // se devuelve una copia ([...]) para que al editar no se modifiquen los datos de ejemplo originales
  if (typeof window === "undefined") return [...zonasMock];
  const raw = window.localStorage.getItem(STORAGE_KEY);
  return raw ? (JSON.parse(raw) as Zona[]) : [...zonasMock];
}

function guardarZonas(zonas: Zona[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(zonas));
}

// true si otra zona (distinta a idActual) ya tiene ese nombre
function nombreRepetido(zonas: Zona[], nombre: string, idActual?: string): boolean {
  return zonas.some(
    (z) => z.id !== idActual && z.nombre.trim().toLowerCase() === nombre.trim().toLowerCase(),
  );
}

// ---------- funciones que usan las páginas ----------

export async function getZonas(): Promise<Zona[]> {
  if (USE_MOCK) return leerZonas();

  const response = await fetch(`${API_URL}/zonas`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("No se pudieron cargar las zonas");
  }
  return response.json();
}

export async function getZona(id: string): Promise<Zona | null> {
  if (USE_MOCK) return leerZonas().find((z) => z.id === id) ?? null;

  const response = await fetch(`${API_URL}/zonas/${id}`, { cache: "no-store" });
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error("No se pudo cargar la zona");
  }
  return response.json();
}

export async function createZona(data: NuevaZona): Promise<Zona> {
  if (USE_MOCK) {
    const zonas = leerZonas();
    if (nombreRepetido(zonas, data.nombre)) {
      // el mensaje es una llave de traducción (errors.nombreDuplicado)
      throw new Error("nombreDuplicado");
    }
    const zona: Zona = { ...data, id: String(Date.now()), likes: 0 };
    guardarZonas([...zonas, zona]);
    return zona;
  }

  const response = await fetch(`${API_URL}/zonas`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json = await response.json();
  if (!response.ok) {
    throw new Error(json.message || "No se pudo crear la zona");
  }
  return json;
}

export async function updateZona(id: string, cambios: Partial<NuevaZona>): Promise<Zona> {
  if (USE_MOCK) {
    const zonas = leerZonas();
    const index = zonas.findIndex((z) => z.id === id);
    if (index === -1) throw new Error("noExiste");
    if (cambios.nombre && nombreRepetido(zonas, cambios.nombre, id)) {
      throw new Error("nombreDuplicado");
    }
    zonas[index] = { ...zonas[index], ...cambios };
    guardarZonas(zonas);
    return zonas[index];
  }

  const response = await fetch(`${API_URL}/zonas/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cambios),
  });
  const json = await response.json();
  if (!response.ok) {
    throw new Error(json.message || "No se pudo actualizar la zona");
  }
  return json;
}

export async function deleteZona(id: string): Promise<void> {
  if (USE_MOCK) {
    guardarZonas(leerZonas().filter((z) => z.id !== id));
    return;
  }

  const response = await fetch(`${API_URL}/zonas/${id}`, { method: "DELETE" });
  if (!response.ok) {
    throw new Error("No se pudo eliminar la zona");
  }
}

export async function likeZona(zonaId: string, userId: string): Promise<void> {
  if (USE_MOCK) return;

  const response = await fetch(`${API_URL}/zonas/${zonaId}/like`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId }),
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.message || "No se pudo dar me gusta");
  }
}
