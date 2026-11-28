"use client";

import { useEffect, useState } from "react";
import { centroLocalidad } from "@/data/localidades";
import { MINIMOS_VACIOS, type FiltroIndicador } from "@/lib/busquedaZonas";
import { buscarZonasMapa } from "@/services/mapa";
import type { Lugar } from "@/services/lugares";
import type { Zona } from "@/services/zonas";

const CENTRO_BOGOTA: [number, number] = [4.625, -74.075];

// coordenadas de la zona: las propias, o el centro de su localidad, o el centro de Bogotá
export function coordenadas(zona: Zona): [number, number] {
  if (zona.lat !== undefined && zona.lng !== undefined) return [zona.lat, zona.lng];
  return centroLocalidad(zona.localidad) ?? CENTRO_BOGOTA;
}

// Estado de los filtros del mapa (HU25 y HU57).
// El filtrado y la distancia los hace el back: cada vez que cambia un filtro
// se le pide la lista a GET /mapa/zonas.
export function useFiltrosMapa() {
  const [estrato, setEstrato] = useState("");
  const [precioMax, setPrecioMax] = useState("");
  const [minimos, setMinimos] = useState<Record<FiltroIndicador, string>>(MINIMOS_VACIOS);
  // filtro "Cerca de un lugar"
  const [lugar, setLugar] = useState<Lugar | null>(null);
  const [radioKm, setRadioKm] = useState("3");

  const [visibles, setVisibles] = useState<Zona[]>([]);
  const [distancias, setDistancias] = useState<Record<string, number>>({});
  const [errorBusqueda, setErrorBusqueda] = useState(false);

  useEffect(() => {
    // si los filtros cambian mientras llega la respuesta, se ignora la vieja
    let vigente = true;
    buscarZonasMapa({ estrato, precioMax, minimos, lugar, radioKm })
      .then((resultados) => {
        if (!vigente) return;
        setVisibles(resultados);
        setDistancias(
          Object.fromEntries(
            resultados
              .filter((r) => r.distanciaKm !== null)
              .map((r) => [r.id, r.distanciaKm as number]),
          ),
        );
        setErrorBusqueda(false);
      })
      .catch(() => {
        if (vigente) setErrorBusqueda(true);
      });
    return () => {
      vigente = false;
    };
  }, [estrato, precioMax, minimos, lugar, radioKm]);

  function limpiar() {
    setEstrato("");
    setPrecioMax("");
    setMinimos(MINIMOS_VACIOS);
    setLugar(null);
  }

  return {
    estrato, setEstrato,
    precioMax, setPrecioMax,
    minimos, setMinimos,
    lugar, setLugar,
    radioKm, setRadioKm,
    distancias, visibles, errorBusqueda, limpiar,
  };
}
