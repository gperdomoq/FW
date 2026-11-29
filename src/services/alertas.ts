// Alertas (R12). Revisión automática en el back con un cron (cada hora); aquí solo se piden, se crean y se editan.
import { ApiError, pedir } from "@/lib/api";

// Indicadores de la zona que una alerta puede vigilar.
export type IndicadorAlerta =
  | "transporte"
  | "contaminacion"
  | "servicios"
  | "distanciaUniversidad"
  | "seguridad"
  | "ocio";

export type CondicionAlerta = "mayorQue" | "menorQue";

export type Alerta = {
  id: string;
  zonaId: string;
  indicador: IndicadorAlerta;
  condicion: CondicionAlerta;
  umbral: number;
  activa: boolean;
};

export type DatosAlerta = Pick<Alerta, "zonaId" | "indicador" | "condicion" | "umbral">;

// Lo que manda el back: ids numéricos.
type AlertaApi = {
  id: number;
  zonaId: number;
  indicador: IndicadorAlerta;
  condicion: CondicionAlerta;
  umbral: number;
  activa: boolean;
};

function aAlerta(a: AlertaApi): Alerta {
  return {
    id: String(a.id),
    zonaId: String(a.zonaId),
    indicador: a.indicador,
    condicion: a.condicion,
    umbral: a.umbral,
    activa: a.activa,
  };
}

// el back espera la zona como número.
function aCuerpo(datos: Partial<DatosAlerta & { activa: boolean }>) {
  const { zonaId, ...resto } = datos;
  return { ...resto, ...(zonaId !== undefined ? { zonaId: Number(zonaId) } : {}) };
}

// HU35
export async function getAlertas(): Promise<Alerta[]> {
  const alertas = await pedir<AlertaApi[]>("/alertas");
  return alertas.map(aAlerta);
}

// null si no existe o no es de la persona.
export async function getAlerta(id: string): Promise<Alerta | null> {
  try {
    return aAlerta(await pedir<AlertaApi>(`/alertas/${id}`));
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
}

// HU32
export async function crearAlerta(datos: DatosAlerta): Promise<Alerta> {
  const alerta = await pedir<AlertaApi>("/alertas", {
    method: "POST",
    body: JSON.stringify(aCuerpo(datos)),
  });
  return aAlerta(alerta);
}

// HU33 (y pausar o activar)
export async function actualizarAlerta(
  id: string,
  cambios: Partial<DatosAlerta & { activa: boolean }>,
): Promise<Alerta> {
  const alerta = await pedir<AlertaApi>(`/alertas/${id}`, {
    method: "PATCH",
    body: JSON.stringify(aCuerpo(cambios)),
  });
  return aAlerta(alerta);
}

// HU34
export function eliminarAlerta(id: string): Promise<void> {
  return pedir<void>(`/alertas/${id}`, { method: "DELETE" });
}
