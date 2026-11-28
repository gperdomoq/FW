// Alertas y su revisión automática
import {
  actualizarAlerta,
  crearAlerta,
  crearNotificacion,
  getAlertas,
  getPreferenciasNotificacion,
  registrarCorreoSimulado,
  type Alerta,
  type CondicionAlerta,
  type IndicadorAlerta,
} from "@/lib/storage";
import { getZonas, type Zona } from "@/services/zonas";

export const INDICADORES_ALERTA: IndicadorAlerta[] = [
  "precioPromedio",
  "transporte",
  "seguridad",
  "contaminacion",
  "servicios",
  "distanciaUniversidad",
  "ocio",
];

export const CONDICIONES_ALERTA: CondicionAlerta[] = ["mayorQue", "menorQue"];

export function valorIndicador(zona: Zona, indicador: IndicadorAlerta): number | undefined {
  return zona[indicador];
}

export function seCumpleCondicion(valor: number, condicion: CondicionAlerta, umbral: number): boolean {
  return condicion === "mayorQue" ? valor > umbral : valor < umbral;
}

function textoComparacion(condicion: CondicionAlerta): string {
  return condicion === "mayorQue" ? "por encima de" : "por debajo de";
}

export async function revisarAlertas(userId: string): Promise<{ revisadas: number; disparadas: number }> {
  const alertas = getAlertas(userId).filter((a) => a.activa);
  if (alertas.length === 0) return { revisadas: 0, disparadas: 0 };

  const zonas = await getZonas();
  const preferencias = getPreferenciasNotificacion(userId);
  const ahora = new Date().toISOString();
  let disparadas = 0;

  for (const alerta of alertas) {
    const zona = zonas.find((z) => z.id === alerta.zonaId);
    if (!zona) continue;

    const valor = valorIndicador(zona, alerta.indicador);
    if (valor === undefined) continue;

    const cambioDeValor = alerta.ultimoValorRevisado === undefined || alerta.ultimoValorRevisado !== valor;
    const cumple = seCumpleCondicion(valor, alerta.condicion, alerta.umbral);

    if (cumple && cambioDeValor) {
      if (preferencias.enPlataforma) {
        crearNotificacion({
          userId,
          alertaId: alerta.id,
          zonaId: zona.id,
          zonaNombre: zona.nombre,
          indicador: alerta.indicador,
          condicion: alerta.condicion,
          umbral: alerta.umbral,
          valor,
        });
      }
      if (preferencias.correo) {
        registrarCorreoSimulado({
          userId,
          asunto: `Convive: ${zona.nombre} cumplió una de tus alertas`,
          cuerpo:
            `El indicador "${alerta.indicador}" de ${zona.nombre} ahora está ${textoComparacion(alerta.condicion)} ` +
            `${alerta.umbral} (valor actual: ${valor}). Entra a Convive para ver el detalle.`,
        });
      }
      disparadas += 1;
      actualizarAlerta(userId, alerta.id, {
        ultimaRevision: ahora,
        ultimoValorRevisado: valor,
        ultimoDisparo: ahora,
      });
    } else {
      actualizarAlerta(userId, alerta.id, { ultimaRevision: ahora, ultimoValorRevisado: valor });
    }
  }

  return { revisadas: alertas.length, disparadas };
}

export type AlertaConZona = Alerta & { zona: Zona | undefined };

export async function getAlertasConZona(userId: string): Promise<AlertaConZona[]> {
  const [alertas, zonas] = await Promise.all([getAlertas(userId), getZonas()]);
  return alertas.map((alerta) => ({ ...alerta, zona: zonas.find((z) => z.id === alerta.zonaId) }));
}

export async function crearAlertaDeEjemplo(userId: string): Promise<void> {
  crearAlerta({ userId, zonaId: "1", indicador: "seguridad", condicion: "mayorQue", umbral: 50 });
  await revisarAlertas(userId);
}
