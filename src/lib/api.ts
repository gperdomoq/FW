// Cliente del back. Todos los servicios piden por aquí para no repetir
// la misma llamada con fetch en cada archivo.

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

// El JWT se guarda en localStorage para que la sesión sobreviva al recargar.
// Va en try/catch porque en el servidor (SSR) localStorage no existe.
const CLAVE_TOKEN = "convive_token";

export function leerToken(): string | null {
  try {
    return localStorage.getItem(CLAVE_TOKEN);
  } catch {
    return null;
  }
}

export function guardarToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(CLAVE_TOKEN, token);
    else localStorage.removeItem(CLAVE_TOKEN);
  } catch {
    // sin localStorage no hay sesión persistente, pero no se cae nada
  }
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = "ApiError";
  }
}

// La API responde { message } con texto o con una lista de errores de validación
async function mensajeDeError(response: Response): Promise<string> {
  try {
    const cuerpo = await response.json();
    const mensaje = cuerpo?.message;
    if (Array.isArray(mensaje)) return mensaje.join(", ");
    if (typeof mensaje === "string") return mensaje;
  } catch {
    // la respuesta no era JSON
  }
  return `La API respondió ${response.status}`;
}

export async function pedir<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  // Si hay token lo mandamos siempre como Bearer: las rutas públicas lo
  // ignoran y las privadas (usuarios, preferencias, historial) lo exigen.
  const headers = new Headers(opciones.headers);
  const token = leerToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  // Si mandamos cuerpo, es JSON (el ValidationPipe del back lo necesita así)
  if (opciones.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_URL}${ruta}`, {
    cache: "no-store",
    ...opciones,
    headers,
  });

  if (!response.ok) {
    throw new ApiError(response.status, await mensajeDeError(response));
  }
  // 204: borrar no devuelve cuerpo
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

// Arma "?a=1&b=2" dejando por fuera lo que no se eligió
export function query(params: Record<string, string | number | undefined>): string {
  const partes = Object.entries(params).filter(
    ([, valor]) => valor !== undefined && valor !== "",
  );
  if (partes.length === 0) return "";
  return `?${partes.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join("&")}`;
}