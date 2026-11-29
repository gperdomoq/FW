"use client";

import { useEffect, useState } from "react";
import { getTema, type TemaForo } from "@/services/foro";

// Un tema por id. tema = null cuando no existe.
export function useTemaForo(id: string): { tema: TemaForo | null; loading: boolean } {
  const [estado, setEstado] = useState<{ id: string; tema: TemaForo | null } | null>(null);

  useEffect(() => {
    let activo = true;
    getTema(id)
      .then((tema) => {
        if (activo) setEstado({ id, tema });
      })
      .catch(() => {
        if (activo) setEstado({ id, tema: null });
      });
    return () => {
      activo = false;
    };
  }, [id]);

  // mientras no llegue la respuesta de este id, se está cargando
  const cargado = estado?.id === id;
  return { tema: cargado ? estado.tema : null, loading: !cargado };
}
