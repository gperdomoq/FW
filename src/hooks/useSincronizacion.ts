"use client";

import { useEffect, useRef, useState } from "react";
import { fuentes } from "@/data/fuentes";
import { getZonas, updateZona } from "@/services/zonas";
import { registrarActualizacion } from "@/services/datos";

export type EstadoSync = "inactivo" | "enCurso" | "completado" | "cancelado" | "error";

// tiempo simulado que "tarda" cada fuente
const MS_POR_FUENTE = 700;

// Simula la sincronización con las fuentes de datos abiertos.
// En el ciclo 2 esto lo hace el back con un cron job.
export function useSincronizacion(onTerminar: () => void) {
  const [estado, setEstado] = useState<EstadoSync>("inactivo");
  const [paso, setPaso] = useState(0);
  // guarda el id del setTimeout para poder cancelarlo
  const timer = useRef<number | null>(null);

  // si el usuario sale de la página, se detiene el temporizador
  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  async function terminar() {
    try {
      const ahora = new Date().toISOString();
      const zonas = await getZonas();
      for (const zona of zonas) {
        await updateZona(zona.id, { actualizadoEn: ahora });
      }
      await registrarActualizacion({ tipo: "automatica", estado: "completado", detalle: String(zonas.length) });
      setEstado("completado");
    } catch {
      await registrarActualizacion({ tipo: "automatica", estado: "error", detalle: "0" });
      setEstado("error");
    }
    onTerminar();
  }

  // consulta la fuente i y programa la siguiente
  function avanzar(i: number) {
    if (i === fuentes.length) {
      terminar();
      return;
    }
    timer.current = window.setTimeout(() => {
      setPaso(i + 1);
      avanzar(i + 1);
    }, MS_POR_FUENTE);
  }

  function iniciar() {
    setEstado("enCurso");
    setPaso(0);
    avanzar(0);
  }

  async function cancelar() {
    if (timer.current) window.clearTimeout(timer.current);
    setEstado("cancelado");
    await registrarActualizacion({ tipo: "automatica", estado: "cancelado", detalle: "0" });
    onTerminar();
  }

  return {
    estado,
    paso,
    total: fuentes.length,
    fuenteActual: fuentes[Math.min(paso, fuentes.length - 1)].nombre,
    iniciar,
    cancelar,
  };
}
