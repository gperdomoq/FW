import { calcularConveniencia, type ResultadoZona } from "@/lib/analisis";
import type { Apartamento, Preferences } from "@/lib/storage";
import type { Zona } from "@/services/zonas";

export type RecomendacionZona = ResultadoZona & { apartamentos: Apartamento[] };

export type RespuestaAsistente =
  | { tipo: "aclarar" }
  | { tipo: "sinZonas" }
  | { tipo: "resultados"; zonas: RecomendacionZona[]; fueraDePresupuesto: boolean };

export type Intencion = {
  categorias: (keyof Preferences)[];
  universidad: boolean;
  presupuesto: number | null;
  habitaciones: number | null;
  lugares: string[]; // nombres/localidades de zonas mencionadas (normalizados)
};

const MAX_ZONAS = 3;
const MAX_APARTAMENTOS = 2;

// palabras que suben el peso de cada categoría de preferencias
const PALABRAS: Record<keyof Preferences, string[]> = {
  transporte: ["transporte", "transmilenio", "bus", "buses", "metro", "movilidad", "ciclorruta", "bici", "estacion"],
  precio: ["economico", "economica", "barato", "barata", "precio", "presupuesto", "costoso", "costosa", "caro", "cara", "arriendo", "ahorrar"],
  seguridad: ["seguro", "segura", "seguridad", "tranquilo", "tranquila", "tranquilidad"],
  calidadAire: ["aire", "contaminacion", "verde", "parque", "parques", "ruido", "silencioso", "tranquilo", "tranquila"],
  restaurantesOcio: ["restaurante", "restaurantes", "ocio", "rumba", "bares", "cafe", "cafes", "comida", "entretenimiento"],
  serviciosEsenciales: ["servicios", "supermercado", "supermercados", "hospital", "hospitales", "comercio", "tiendas", "farmacia"],
};

const PALABRAS_UNIVERSIDAD = ["universidad", "universidades", "universitario", "universitaria", "campus", "estudiar", "estudiante", "estudiantes"];
const PALABRAS_HABITACION = ["habitacion", "habitaciones", "cuarto", "cuartos", "alcoba", "alcobas", "hab", "habs"];

// minúsculas y sin tildes: "Económico" -> "economico"
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function palabras(texto: string): string[] {
  return normalizar(texto).split(/[^a-z0-9.,]+/).filter(Boolean);
}

function coincide(token: string, clave: string): boolean {
  // las claves largas funcionan como raíz ("transport" cubre "transportes")
  return token === clave || (clave.length >= 5 && token.startsWith(clave));
}

// Convierte "1.500.000", "1500000", "1,5 millones", "2M" o "900 mil" a pesos.
function leerMonto(numero: string, unidad: string | undefined): number | null {
  const u = unidad ?? "";
  if (u.startsWith("mill") || u === "m") {
    const valor = Number(numero.replace(",", "."));
    return Number.isFinite(valor) ? valor * 1_000_000 : null;
  }
  const entero = Number(numero.replace(/[.,]/g, ""));
  if (!Number.isFinite(entero)) return null;
  if (u === "mil") return entero * 1000;
  return entero >= 100_000 ? entero : null;
}

// Extrae qué pide el usuario en un mensaje.
export function interpretar(texto: string, zonas: Zona[]): Intencion {
  const norm = normalizar(texto);
  const tokens = palabras(texto);

  const categorias = (Object.keys(PALABRAS) as (keyof Preferences)[]).filter((cat) =>
    tokens.some((tk) => PALABRAS[cat].some((clave) => coincide(tk, clave))),
  );
  const universidad = tokens.some((tk) => PALABRAS_UNIVERSIDAD.some((clave) => coincide(tk, clave)));

  let presupuesto: number | null = null;
  let habitaciones: number | null = null;
  const numeros = /(\d+(?:[.,]\d+)*)\s*(millones|millon|mil|m\b|habitaciones|habitacion|cuartos|cuarto|alcobas|alcoba|habs?\b)?/g;
  for (const m of norm.matchAll(numeros)) {
    const unidad = m[2];
    if (unidad && PALABRAS_HABITACION.includes(unidad)) {
      habitaciones = Number(m[1]);
      continue;
    }
    const monto = leerMonto(m[1], unidad);
    if (monto !== null) presupuesto = monto;
  }

  // se compara con espacios alrededor para no confundir "suba" con "subasta"
  const conEspacios = ` ${norm.replace(/[^a-z0-9]+/g, " ")} `;
  const lugares = zonas
    .flatMap((z) => [normalizar(z.nombre), normalizar(z.localidad)])
    .filter((lugar, i, arr) => lugar.length > 2 && arr.indexOf(lugar) === i && conEspacios.includes(` ${lugar} `));

  return { categorias, universidad, presupuesto, habitaciones, lugares };
}

// Junta varios mensajes de la conversación: lo nuevo se suma y
// el presupuesto / habitaciones más recientes reemplazan a los anteriores.
export function combinarIntenciones(intenciones: Intencion[]): Intencion {
  return intenciones.reduce<Intencion>(
    (acc, it) => ({
      categorias: [...new Set([...acc.categorias, ...it.categorias])],
      universidad: acc.universidad || it.universidad,
      presupuesto: it.presupuesto ?? acc.presupuesto,
      habitaciones: it.habitaciones ?? acc.habitaciones,
      lugares: it.lugares.length > 0 ? it.lugares : acc.lugares,
    }),
    { categorias: [], universidad: false, presupuesto: null, habitaciones: null, lugares: [] },
  );
}

function tieneSenales(it: Intencion): boolean {
  return it.categorias.length > 0 || it.universidad || it.presupuesto !== null || it.habitaciones !== null || it.lugares.length > 0;
}

function limitar(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function nivelDe(total: number): ResultadoZona["nivel"] {
  return total >= 75 ? "alto" : total >= 50 ? "medio" : "bajo";
}

// apartamentos que pertenecen a la zona (por id o por localidad)
export function apartamentosDeZona(zona: Zona, apartamentos: Apartamento[]): Apartamento[] {
  const localidad = normalizar(zona.localidad);
  return apartamentos.filter(
    (a) => a.zonaId === zona.id || (!a.zonaId && normalizar(a.localidad) === localidad),
  );
}

/**
 * @param mensajes mensajes del usuario en la conversación activa, el último es el nuevo
 */
export function recomendar(
  mensajes: string[],
  zonas: Zona[],
  apartamentos: Apartamento[],
  preferencias: Preferences,
): RespuestaAsistente {
  const ultimo = mensajes[mensajes.length - 1] ?? "";
  const intencion = combinarIntenciones(mensajes.map((m) => interpretar(m, zonas)));
  const totalPalabras = mensajes.join(" ").trim().split(/\s+/).filter(Boolean).length;

  // consulta demasiado corta y sin nada concreto: pedir más detalle
  if (!ultimo.trim() || (totalPalabras < 3 && !tieneSenales(intencion))) {
    return { tipo: "aclarar" };
  }
  if (zonas.length === 0) return { tipo: "sinZonas" };

  // lo que el usuario menciona pesa el máximo (5) sobre sus preferencias guardadas
  const pesos: Preferences = { ...preferencias };
  for (const cat of intencion.categorias) pesos[cat] = 5;

  // si nombró zonas o localidades concretas, se buscan solo ahí
  let candidatas = zonas;
  if (intencion.lugares.length > 0) {
    const filtradas = zonas.filter(
      (z) => intencion.lugares.includes(normalizar(z.nombre)) || intencion.lugares.includes(normalizar(z.localidad)),
    );
    if (filtradas.length > 0) candidatas = filtradas;
  }

  const evaluadas: RecomendacionZona[] = candidatas.map((zona) => {
    const base = calcularConveniencia(zona, pesos);
    let total = base.total;
    if (intencion.universidad) {
      total = limitar(total * 0.75 + (zona.distanciaUniversidad ?? 50) * 0.25);
    }

    const aptos = apartamentosDeZona(zona, apartamentos)
      .filter((a) => intencion.presupuesto === null || a.precio <= intencion.presupuesto)
      .filter((a) => intencion.habitaciones === null || a.habitaciones >= intencion.habitaciones)
      .sort((a, b) => a.precio - b.precio);

    return { ...base, total, nivel: nivelDe(total), apartamentos: aptos.slice(0, MAX_APARTAMENTOS) };
  });

  // con presupuesto: primero las zonas que caben (precio promedio o algún apartamento)
  let fueraDePresupuesto = false;
  let finales = evaluadas;
  if (intencion.presupuesto !== null) {
    const presupuesto = intencion.presupuesto;
    const dentro = evaluadas.filter((r) => {
      const zona = candidatas.find((z) => z.id === r.zonaId)!;
      return zona.precioPromedio <= presupuesto || r.apartamentos.length > 0;
    });
    if (dentro.length > 0) finales = dentro;
    else fueraDePresupuesto = true;
  }

  finales = [...finales]
    .sort((a, b) => b.total - a.total || b.apartamentos.length - a.apartamentos.length)
    .slice(0, MAX_ZONAS);

  return { tipo: "resultados", zonas: finales, fueraDePresupuesto };
}
