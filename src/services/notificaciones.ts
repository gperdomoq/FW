// Notificaciones (R13). El back las crea cuando el cron revisa las alertas: una
// por cada canal que la persona tenga activado (plataforma y/o correo).
import { pedir, query } from "@/lib/api";
import type { CondicionAlerta, IndicadorAlerta } from "@/services/alertas";

export type CanalNotificacion = "plataforma" | "correo";

export type Notificacion = {
  id: string;
  zonaId?: string;
  zonaNombre: string;
  indicador: IndicadorAlerta;
  condicion: CondicionAlerta;
  umbral: number;
  valor: number;
  canal: CanalNotificacion;
  leida: boolean;
  createdAt: string;
};

export type PreferenciasNotificacion = {
  enPlataforma: boolean;
  correo: boolean;
};

export const PREFERENCIAS_NOTIFICACION_POR_DEFECTO: PreferenciasNotificacion = {
  enPlataforma: true,
  correo: true,
};

type NotificacionApi = {
  id: number;
  zonaId: number | null;
  zonaNombre: string;
  indicador: IndicadorAlerta;
  condicion: CondicionAlerta;
  umbral: number;
  valor: number;
  canal: CanalNotificacion;
  leida: boolean;
  createdAt: string;
};

function aNotificacion(n: NotificacionApi): Notificacion {
  return {
    id: String(n.id),
    zonaId: n.zonaId === null ? undefined : String(n.zonaId),
    zonaNombre: n.zonaNombre,
    indicador: n.indicador,
    condicion: n.condicion,
    umbral: n.umbral,
    valor: n.valor,
    canal: n.canal,
    leida: n.leida,
    createdAt: n.createdAt,
  };
}

// Avisa a la campana y a la lista de que algo cambió 
function avisarCambio(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("convive:notificaciones"));
}

// HU36 (plataforma) y HU37 (correo)
export async function getNotificaciones(canal?: CanalNotificacion): Promise<Notificacion[]> {
  const notificaciones = await pedir<NotificacionApi[]>(`/notificaciones${query({ canal })}`);
  return notificaciones.map(aNotificacion);
}

export async function marcarNotificacionLeida(id: string): Promise<void> {
  await pedir<unknown>(`/notificaciones/${id}/leida`, { method: "PATCH" });
  avisarCambio();
}

export async function marcarTodasLasNotificacionesLeidas(): Promise<void> {
  await pedir<void>("/notificaciones/leidas", { method: "PATCH" });
  avisarCambio();
}

export async function eliminarNotificacion(id: string): Promise<void> {
  await pedir<void>(`/notificaciones/${id}`, { method: "DELETE" });
  avisarCambio();
}

// HU38
export async function getPreferenciasNotificacion(): Promise<PreferenciasNotificacion> {
  const { enPlataforma, correo } = await pedir<PreferenciasNotificacion>("/notificaciones/preferencias");
  return { enPlataforma, correo };
}

export async function guardarPreferenciasNotificacion(
  preferencias: PreferenciasNotificacion,
): Promise<PreferenciasNotificacion> {
  const { enPlataforma, correo } = await pedir<PreferenciasNotificacion>("/notificaciones/preferencias", {
    method: "PUT",
    body: JSON.stringify(preferencias),
  });
  return { enPlataforma, correo };
}
