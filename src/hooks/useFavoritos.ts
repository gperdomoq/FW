"use client";
import { useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import { viviendaApi } from "@/services/vivienda";
import { useDatosVivienda } from "./useDatosVivienda";

export function useFavoritos() {
  const { user } = useAuth();
  const load = useCallback(() => user ? viviendaApi<string[]>("/apartamentos/favoritos") : [], [user]);
  return useDatosVivienda(load).data ?? [];
}
