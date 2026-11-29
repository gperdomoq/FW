// Foro (R15): temas y comentarios. Solo deja borrar si el tema o el comentario es de la persona.
import { ApiError, pedir, query } from "@/lib/api";

export type TemaForo = {
  id: string;
  userId: string;
  autor: string;
  zonaId?: string;
  zonaNombre?: string;
  titulo: string;
  contenido: string;
  createdAt: string;
};

export type ComentarioForo = {
  id: string;
  temaId: string;
  userId: string;
  autor: string;
  contenido: string;
  createdAt: string;
};

export type NuevoTema = { titulo: string; contenido: string; zonaId?: string };

// Lo que manda el back: ids numéricos y null en lo opcional
type TemaApi = {
  id: number;
  userId: number;
  autor: string;
  zonaId: number | null;
  zonaNombre: string | null;
  titulo: string;
  contenido: string;
  createdAt: string;
};

type ComentarioApi = {
  id: number;
  temaId: number;
  userId: number;
  autor: string;
  contenido: string;
  createdAt: string;
};

function aTema(t: TemaApi): TemaForo {
  return {
    id: String(t.id),
    userId: String(t.userId),
    autor: t.autor,
    zonaId: t.zonaId === null ? undefined : String(t.zonaId),
    zonaNombre: t.zonaNombre ?? undefined,
    titulo: t.titulo,
    contenido: t.contenido,
    createdAt: t.createdAt,
  };
}

function aComentario(c: ComentarioApi): ComentarioForo {
  return {
    id: String(c.id),
    temaId: String(c.temaId),
    userId: String(c.userId),
    autor: c.autor,
    contenido: c.contenido,
    createdAt: c.createdAt,
  };
}

// Avisa a las listas de que algo cambió 
function avisarCambio(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("convive:foro"));
  window.dispatchEvent(new Event("convive:comentariosForo"));
}

// HU42: del más reciente al más antiguo, con filtro opcional por zona
export async function getTemas(zonaId?: string): Promise<TemaForo[]> {
  const temas = await pedir<TemaApi[]>(`/foro/temas${query({ zonaId })}`);
  return temas.map(aTema);
}

// null si no existe 
export async function getTema(id: string): Promise<TemaForo | null> {
  try {
    return aTema(await pedir<TemaApi>(`/foro/temas/${id}`));
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
}

// HU39
export async function crearTema(datos: NuevoTema): Promise<TemaForo> {
  const tema = await pedir<TemaApi>("/foro/temas", {
    method: "POST",
    body: JSON.stringify({
      titulo: datos.titulo,
      contenido: datos.contenido,
      ...(datos.zonaId ? { zonaId: Number(datos.zonaId) } : {}),
    }),
  });
  avisarCambio();
  return aTema(tema);
}

// HU41
export async function eliminarTema(id: string): Promise<void> {
  await pedir<void>(`/foro/temas/${id}`, { method: "DELETE" });
  avisarCambio();
}

// HU42: del más antiguo al más reciente
export async function getComentarios(temaId: string): Promise<ComentarioForo[]> {
  const comentarios = await pedir<ComentarioApi[]>(`/foro/temas/${temaId}/comentarios`);
  return comentarios.map(aComentario);
}

// HU40
export async function crearComentario(temaId: string, contenido: string): Promise<ComentarioForo> {
  const comentario = await pedir<ComentarioApi>(`/foro/temas/${temaId}/comentarios`, {
    method: "POST",
    body: JSON.stringify({ contenido }),
  });
  avisarCambio();
  return aComentario(comentario);
}

// HU41
export async function eliminarComentario(id: string): Promise<void> {
  await pedir<void>(`/foro/comentarios/${id}`, { method: "DELETE" });
  avisarCambio();
}
