"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { usePreferencias } from "@/hooks/usePreferencias";
import { registrarEntrada } from "@/services/historial";
import { calcularConveniencia, type ResultadoZona } from "@/lib/analisis";
import type { Zona } from "@/services/zonas";
import { getAnalisisPrevios, guardarAnalisis, ultimoPorZona } from "@/services/analisis";

export type EstadoAnalisis = "inactivo" | "calculando" | "listo";

// tiempo simulado de cálculo 
const MS_CALCULO = 800;

export function useAnalisis() {
  const { user } = useAuth();
  // las preferenciasdel back
  const { preferencias, cargando } = usePreferencias();
  const [estado, setEstado] = useState<EstadoAnalisis>("inactivo");
  const [resultados, setResultados] = useState<ResultadoZona[]>([]);
  // puntaje del análisis anterior de cada zona (HU28), para mostrar el cambio
  const [anteriores, setAnteriores] = useState<Record<string, number>>({});
  // cuenta los cálculos terminados; sirve para recargar la lista de análisis previos
  const [calculos, setCalculos] = useState(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  // se llama solo cuando el usuario oprime "Calcular"
  function calcular(zonas: Zona[], etiquetaHistorial: string) {
    if (!user || !preferencias) return;
    setEstado("calculando");
    timer.current = window.setTimeout(async () => {
      const res = zonas
        .map((z) => calcularConveniencia(z, preferencias))
        .sort((a, b) => b.total - a.total);
      // antes de guardar, se lee el último puntaje de cada zona
      setAnteriores(ultimoPorZona(await getAnalisisPrevios(user.id)));
      guardarAnalisis(user.id, res);
      setResultados(res);
      setEstado("listo");
      setCalculos((n) => n + 1);
      void registrarEntrada({ type: "analisis", label: etiquetaHistorial });
    }, MS_CALCULO);
  }

  function cancelar() {
    if (timer.current) window.clearTimeout(timer.current);
    setEstado("inactivo");
  }

  
  return { user, cargandoSesion: cargando, preferencias, estado, resultados, anteriores, calculos, calcular, cancelar };
}