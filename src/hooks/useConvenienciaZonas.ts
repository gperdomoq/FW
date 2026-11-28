"use client";

import { useMemo } from "react";
import { usePreferencias } from "@/hooks/usePreferencias";
import { calcularConveniencia } from "@/lib/analisis";
import type { Zona } from "@/services/zonas";

// puntaje de conveniencia de cada zona para el usuario
export function useConvenienciaZonas(zonas: Zona[]): Record<string, number> {
  // las preferencias vienen del back; sin sesión (o si fallan) no hay puntajes
  const { preferencias } = usePreferencias();

  return useMemo(() => {
    const puntajes: Record<string, number> = {};
    if (!preferencias) return puntajes;
    for (const z of zonas) puntajes[z.id] = calcularConveniencia(z, preferencias).total;
    return puntajes;
  }, [zonas, preferencias]);
}