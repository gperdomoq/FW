"use client";
import { useCallback } from "react";
import { getApartamentos, getZonasVivienda } from "@/services/vivienda";
import type { FiltroApartamentos } from "@/lib/vivienda";
import { useDatosVivienda } from "./useDatosVivienda";
export function useApartamentos(filtros?: FiltroApartamentos) {
  const load = useCallback(() => getApartamentos(filtros), [filtros]);
  const { data, ...state } = useDatosVivienda(load);
  return { apartamentos: data ?? [], ...state };
}
export function useZonasVivienda() {
  const { data, ...state } = useDatosVivienda(getZonasVivienda);
  return { zonas: data ?? [], ...state };
}
