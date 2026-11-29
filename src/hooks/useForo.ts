"use client";

import { useEffect, useState } from "react";
import { getTemas, type TemaForo } from "@/services/foro";

export function useForo(): { temas: TemaForo[]; loading: boolean; error: boolean } {
  const [temas, setTemas] = useState<TemaForo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let activo = true;
    const cargar = () => {
      getTemas()
        .then((datos) => {
          if (!activo) return;
          setTemas(datos);
          setError(false);
        })
        .catch(() => {
          if (activo) setError(true);
        })
        .finally(() => {
          if (activo) setLoading(false);
        });
    };
    cargar();
    window.addEventListener("convive:foro", cargar);
    return () => {
      activo = false;
      window.removeEventListener("convive:foro", cargar);
    };
  }, []);

  return { temas, loading, error };
}
