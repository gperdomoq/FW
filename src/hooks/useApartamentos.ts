"use client";
import { getApartamentos } from "@/lib/storage";
import { useDatosVivienda } from "./useDatosVivienda";
export function useApartamentos() {
  const { data, ...state } = useDatosVivienda(getApartamentos);
  return { apartamentos: data ?? [], ...state };
}
