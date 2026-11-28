"use client";
import { getOpiniones, getZonaOpiniones } from "@/lib/storage";
import { useDatosVivienda } from "./useDatosVivienda";
export function useOpiniones() {
  const { data, ...state } = useDatosVivienda(getOpiniones);
  return { opiniones: data ?? [], ...state };
}
export function useOpinionesZona() {
  const { data, ...state } = useDatosVivienda(getZonaOpiniones);
  return { opiniones: data ?? [], ...state };
}
