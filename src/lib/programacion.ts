// Calcula la próxima ejecución de la actualización automática (HU21).
// Función pura: recibe la programación y la fecha actual.
import type { ProgramacionSync } from "@/services/datos";

export function proximaEjecucion(programacion: ProgramacionSync, ahora: Date): Date | null {
  if (!programacion.activa) return null;

  const [horas, minutos] = programacion.hora.split(":").map(Number);
  const proxima = new Date(ahora);
  proxima.setHours(horas, minutos, 0, 0);

  // si la hora de hoy ya pasó, se corre un periodo hacia adelante
  if (proxima <= ahora) {
    if (programacion.frecuencia === "diaria") proxima.setDate(proxima.getDate() + 1);
    if (programacion.frecuencia === "semanal") proxima.setDate(proxima.getDate() + 7);
    if (programacion.frecuencia === "mensual") proxima.setMonth(proxima.getMonth() + 1);
  }
  return proxima;
}
