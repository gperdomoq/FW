"use client";

import { useEffect, useState } from "react";
import type { CriteriosBusquedaZonas } from "@/lib/busquedaZonas";
import { buscarZonas } from "@/services/busquedaZonas";
import type { Zona } from "@/services/zonas";

// Zonas que cumplen los criterios de búsqueda (R06).
export function useBusquedaZonas(criterios: CriteriosBusquedaZonas) {
  // los criterios llegan como objeto nuevo
  const clave = JSON.stringify(criterios);
  const [estado, setEstado] = useState<{ clave: string; zonas: Zona[]; error: boolean } | null>(null);

  useEffect(() => {
    let activo = true;
    buscarZonas(JSON.parse(clave) as CriteriosBusquedaZonas)
      .then((zonas) => {
        if (activo) setEstado({ clave, zonas, error: false });
      })
      .catch(() => {
        if (activo) setEstado({ clave, zonas: [], error: true });
      });
    return () => {
      activo = false;
    };
  }, [clave]);

  const cargado = estado?.clave === clave;
  return {
    zonas: cargado ? estado.zonas : [],
    loading: !cargado,
    error: cargado ? estado.error : false,
  };
}
