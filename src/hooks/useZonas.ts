"use client";

import { useEffect, useState } from "react";
import { getZonas, type Zona } from "@/services/zonas";

// Carga las zonas desde el servicio y expone el estado de carga y error.
// Cualquier página que necesite la lista de zonas usa este hook.
export function useZonas() {
  const [zonas, setZonas] = useState<Zona[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // se ejecuta una vez, cuando el componente aparece en el navegador
  useEffect(() => {
    getZonas()
      .then((data) => setZonas(data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  return { zonas, loading, error };
}
