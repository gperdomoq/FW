// Fuentes de datos abiertos que alimentan los indicadores de cada zona (R05).
// En el ciclo 1 el front solo las muestra y simula la actualización.
// En el ciclo 2 el back las descarga (cron job) y actualiza la base de datos.

export type Fuente = {
  id: string;
  nombre: string;
  entidad: string;
  url: string;
  indicador: "limites" | "estrato" | "transporte" | "contaminacion" | "seguridad" | "servicios";
};

export const fuentes: Fuente[] = [
  {
    id: "localidades",
    nombre: "Localidad. Bogotá D.C.",
    entidad: "Datos Abiertos Bogotá",
    url: "https://datosabiertos.bogota.gov.co/dataset/localidad-bogota-d-c",
    indicador: "limites",
  },
  {
    id: "estratos",
    nombre: "Estratificación por manzana",
    entidad: "Secretaría Distrital de Planeación",
    url: "https://datosabiertos.bogota.gov.co/dataset/estratificacion-para-bogota",
    indicador: "estrato",
  },
  {
    id: "transmilenio",
    nombre: "Estaciones troncales de TransMilenio",
    entidad: "TransMilenio S.A.",
    url: "https://datosabiertos.bogota.gov.co/dataset/estaciones-troncales-de-transmilenio",
    indicador: "transporte",
  },
  {
    id: "aire",
    nombre: "Red de Monitoreo de Calidad del Aire (RMCAB)",
    entidad: "Secretaría Distrital de Ambiente",
    url: "https://www.ambientebogota.gov.co/red-de-monitoreo-de-calidad-del-aire-de-bogota-rmcab",
    indicador: "contaminacion",
  },
  {
    id: "delitos",
    nombre: "Delito de alto impacto",
    entidad: "Secretaría Distrital de Seguridad",
    url: "https://datosabiertos.bogota.gov.co/dataset/delito-de-alto-impacto-bogota-d-c",
    indicador: "seguridad",
  },
  {
    id: "servicios",
    nombre: "Google Places (restaurantes, supermercados, farmacias)",
    entidad: "Google",
    url: "https://developers.google.com/maps/documentation/places/web-service",
    indicador: "servicios",
  },
];
