// Opciones del formulario de alertas (R12). Son las mismas que acepta el back;
// la revisión de las alertas la hace el cron del back..
import type { CondicionAlerta, IndicadorAlerta } from "@/services/alertas";

export const INDICADORES_ALERTA: IndicadorAlerta[] = [
  "transporte",
  "seguridad",
  "contaminacion",
  "servicios",
  "distanciaUniversidad",
  "ocio",
];

export const CONDICIONES_ALERTA: CondicionAlerta[] = ["mayorQue", "menorQue"];

// Los indicadores de las zonas van de 0 a 100, y el back pide el entero en ese rango.
export const UMBRAL_MIN = 0;
export const UMBRAL_MAX = 100;
