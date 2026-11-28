// Formato de fechas según el idioma (es-CO o en-US).
// Lo usan el registro de datos, la programación y los análisis previos.
export function formatoFecha(fecha: string | Date, locale: string, estilo: "medium" | "full" = "medium"): string {
  return new Date(fecha).toLocaleString(locale === "en" ? "en-US" : "es-CO", { dateStyle: estilo, timeStyle: "short" });
}
