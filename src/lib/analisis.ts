// Análisis personalizado (R11): qué tan conveniente es una zona para un usuario.
// Función pura: recibe datos y devuelve un resultado, sin tocar React ni localStorage.
import type { Preferences } from "@/lib/storage";
import type { Zona } from "@/services/zonas";

export type Categoria = keyof Preferences;

export type ResultadoZona = {
  zonaId: string;
  nombre: string;
  total: number; // 0 a 100
  nivel: "alto" | "medio" | "bajo";
  categorias: { clave: Categoria; valor: number; peso: number }[];
};

// rango de arriendos que usamos para convertir el precio a puntaje
const PRECIO_MIN = 800000;
const PRECIO_MAX = 2500000;
// si a una zona le falta un indicador, se toma un valor neutro
const NEUTRO = 50;

function limitar(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

// convierte cada dato de la zona a un puntaje de 0 a 100 (más alto = mejor)
function puntajeCategoria(zona: Zona, clave: Categoria): number {
  switch (clave) {
    case "transporte":
      return zona.transporte ?? NEUTRO;
    case "precio":
      // más barato = mejor
      return limitar(100 - ((zona.precioPromedio - PRECIO_MIN) / (PRECIO_MAX - PRECIO_MIN)) * 100);
    case "seguridad":
      return zona.seguridad ?? NEUTRO;
    case "calidadAire":
      // contaminación alta = aire malo
      return zona.contaminacion === undefined ? NEUTRO : 100 - zona.contaminacion;
    case "restaurantesOcio":
      return zona.ocio ?? NEUTRO;
    case "serviciosEsenciales":
      return zona.servicios ?? NEUTRO;
  }
}

export function nivelConveniencia(total: number): ResultadoZona["nivel"] {
  return total >= 75 ? "alto" : total >= 50 ? "medio" : "bajo";
}

// Promedio ponderado: cada categoría pesa lo que el usuario dijo (1 a 5).
// total = suma(peso × puntaje) / suma(pesos)
export function calcularConveniencia(zona: Zona, preferencias: Preferences): ResultadoZona {
  const claves = Object.keys(preferencias) as Categoria[];
  let suma = 0;
  let sumaPesos = 0;

  const categorias = claves.map((clave) => {
    const valor = puntajeCategoria(zona, clave);
    const peso = preferencias[clave];
    suma += valor * peso;
    sumaPesos += peso;
    return { clave, valor, peso };
  });

  const total = sumaPesos === 0 ? 0 : limitar(suma / sumaPesos);
  const nivel = nivelConveniencia(total);

  // las categorías más importantes para el usuario van primero
  categorias.sort((a, b) => b.peso - a.peso);

  return { zonaId: zona.id, nombre: zona.nombre, total, nivel, categorias };
}
