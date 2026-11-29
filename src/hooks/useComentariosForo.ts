"use client";

import { useEffect, useState } from "react";
import { getComentarios, type ComentarioForo } from "@/services/foro";

// Comentarios de un tema, del más antiguo al más reciente. Se vuelven a leer cuando alguien comenta o borra un 
// comentario.
export function useComentariosForo(temaId: string): { comentarios: ComentarioForo[]; loading: boolean } {
  const [estado, setEstado] = useState<{ temaId: string; comentarios: ComentarioForo[] } | null>(null);

  useEffect(() => {
    let activo = true;
    const cargar = () => {
      getComentarios(temaId)
        .then((comentarios) => {
          if (activo) setEstado({ temaId, comentarios });
        })
        .catch(() => {
          if (activo) setEstado({ temaId, comentarios: [] });
        });
    };
    cargar();
    window.addEventListener("convive:comentariosForo", cargar);
    return () => {
      activo = false;
      window.removeEventListener("convive:comentariosForo", cargar);
    };
  }, [temaId]);

  const cargado = estado?.temaId === temaId;
  return { comentarios: cargado ? estado.comentarios : [], loading: !cargado };
}
