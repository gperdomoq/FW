// Registro de actualizaciones de la información geográfica (R05).
// Mientras no haya back se guarda en localStorage.

const STORAGE_KEY = "convive:actualizaciones";

export type Actualizacion = {
  id: string;
  fecha: string; // ISO
  tipo: "manual" | "automatica";
  estado: "completado" | "cancelado" | "error";
  detalle: string; // manual: nombre de la zona; automática: cuántas zonas
};

function leer(): Actualizacion[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(STORAGE_KEY);
  return raw ? (JSON.parse(raw) as Actualizacion[]) : [];
}

// más recientes primero
export async function getActualizaciones(): Promise<Actualizacion[]> {
  return leer().sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export async function registrarActualizacion(
  data: Omit<Actualizacion, "id" | "fecha">,
): Promise<void> {
  const nueva: Actualizacion = {
    ...data,
    id: String(Date.now()),
    fecha: new Date().toISOString(),
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...leer(), nueva]));
}

// ---------- Programación de la actualización automática (HU21) ----------
// En el ciclo 1 solo se guarda la configuración; en el ciclo 2 el back
// ejecuta el cron job con esta programación.

const PROGRAMACION_KEY = "convive:programacion-sync";

export type Frecuencia = "diaria" | "semanal" | "mensual";

export type ProgramacionSync = {
  activa: boolean;
  frecuencia: Frecuencia;
  hora: string; // "HH:MM"
};

export const PROGRAMACION_INICIAL: ProgramacionSync = {
  activa: false,
  frecuencia: "semanal",
  hora: "03:00",
};

export async function getProgramacion(): Promise<ProgramacionSync> {
  if (typeof window === "undefined") return PROGRAMACION_INICIAL;
  const raw = window.localStorage.getItem(PROGRAMACION_KEY);
  return raw ? (JSON.parse(raw) as ProgramacionSync) : PROGRAMACION_INICIAL;
}

export async function guardarProgramacion(programacion: ProgramacionSync): Promise<void> {
  window.localStorage.setItem(PROGRAMACION_KEY, JSON.stringify(programacion));
}
