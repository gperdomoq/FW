// token
import { pedir, query } from "@/lib/api";
import type { HistoryEntry, HistoryType } from "@/lib/storage";


type EntradaApi = {
  id: number;
  type: HistoryType;
  label: string;
  href: string | null;
  createdAt: string;
};

// ids de texto y href opcional
function aEntrada(e: EntradaApi): HistoryEntry {
  return {
    id: String(e.id),
    type: e.type,
    label: e.label,
    createdAt: e.createdAt,
    href: e.href ?? undefined,
  };
}

// HU09 y HU10
export async function listarHistorial(tipo?: HistoryType): Promise<HistoryEntry[]> {
  const entradas = await pedir<EntradaApi[]>(`/historial${query({ type: tipo })}`);
  return entradas.map(aEntrada);
}

// registra lo de las personas
export async function registrarEntrada(entrada: {
  type: HistoryType;
  label: string;
  href?: string;
}): Promise<void> {
  try {
    await pedir<unknown>("/historial", {
      method: "POST",
      // el back limita el texto a 200 caracteres
      body: JSON.stringify({ ...entrada, label: entrada.label.slice(0, 200) }),
    });
  } catch {
    //por si no hay hisotirla
  }
}

// HU11
export function eliminarEntrada(id: string): Promise<void> {
  return pedir<void>(`/historial/${id}`, { method: "DELETE" });
}

// HU12
export function vaciarHistorial(): Promise<void> {
  return pedir<void>("/historial", { method: "DELETE" });
}