"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

export type PuntoMapa = {
  id: string;
  nombre: string;
  tipo: "apartamento" | "zona" | "lugar";
  lat: number;
  lng: number;
  href: string;
  color?: string;
  etiqueta?: string;
};

type Props = {
  puntos: PuntoMapa[];
  centro?: [number, number];
  zoom?: number;
  onPick?: (lat: number, lng: number) => void;
  seleccionado?: string;
  onSelect?: (id: string) => void;
  resaltado?: string | null;
  onHover?: (id: string | null) => void;
  circulo?: { lat: number; lng: number; radioKm: number } | null;
  zoomRueda?: boolean;
  espacioLados?: { izquierda: number; derecha: number };
  className?: string;
};

function radioBase(punto: PuntoMapa): number {
  if (punto.etiqueta) return 13;
  return punto.tipo === "apartamento" ? 10 : 8;
}

export default function MapaUbicaciones({
  puntos, centro, zoom, onPick, seleccionado, onSelect, resaltado, onHover, circulo, zoomRueda, espacioLados, className,
}: Props) {
  const t = useTranslations("Housing");
  const element = useRef<HTMLDivElement>(null);
  const pick = useRef(onPick);
  const pointMarkers = useRef<{ punto: PuntoMapa; marker: import("leaflet").CircleMarker }[]>([]);
  const select = useRef(onSelect);
  const hover = useRef(onHover);
  const rueda = useRef(zoomRueda ?? false);
  const capaCirculo = useRef<import("leaflet").Circle | null>(null);
  useEffect(() => { select.current = onSelect; }, [onSelect]);
  useEffect(() => { hover.current = onHover; }, [onHover]);
  const centerLat = centro?.[0];
  const centerLng = centro?.[1];
  useEffect(() => { pick.current = onPick; }, [onPick]);
  const [runtime, setRuntime] = useState<{
    L: typeof import("leaflet");
    map: import("leaflet").Map;
    markers: import("leaflet").LayerGroup;
  } | null>(null);

  // Create one map per mounted component. Updating results only changes its layers.
  useEffect(() => {
    let disposed = false;
    let map: import("leaflet").Map | undefined;
    import("leaflet").then((L) => {
      if (disposed || !element.current) return;
      map = L.map(element.current, {
        scrollWheelZoom: rueda.current,
        zoomAnimation: false,
        fadeAnimation: false,
        markerZoomAnimation: false,
        inertia: false,
      }).setView([4.625, -74.075], 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);
      const markers = L.layerGroup().addTo(map);
      map.on("click", (event) => pick.current?.(event.latlng.lat, event.latlng.lng));
      setRuntime({ L, map, markers });
    });
    return () => {
      disposed = true;
      if (map) {
        map.stop();
        map.remove();
      }
    };
  }, []);

  useEffect(() => {
    if (!runtime) return;
    const { L, map, markers } = runtime;
    map.stop();
    markers.clearLayers();
    pointMarkers.current = [];
    for (const punto of puntos) {
      const marker = L.circleMarker([punto.lat, punto.lng], {
        radius: radioBase(punto),
        color: "#fff", weight: 2,
        fillColor: punto.color ?? (punto.tipo === "apartamento" ? "#1f3d3a" : punto.tipo === "lugar" ? "#c9b89d" : "#b75f3b"),
        fillOpacity: 1,
      }).addTo(markers);
      if (punto.etiqueta) {
        marker.bindTooltip(punto.etiqueta, { permanent: true, direction: "center", className: "pin-etiqueta" });
      }
      const popup = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = `${punto.tipo === "apartamento" ? t("apartmentPin") : punto.tipo === "lugar" ? t("placePin") : t("zonePin")}: ${punto.nombre}`;
      const link = document.createElement("a");
      link.href = punto.href;
      link.textContent = t("seeDetails");
      link.style.display = "block";
      popup.append(title, link);
      marker.bindPopup(popup, { autoPan: false });
      marker.on("click", () => select.current?.(punto.id));
      marker.on("mouseover", () => hover.current?.(punto.id));
      marker.on("mouseout", () => hover.current?.(null));
      pointMarkers.current.push({ punto, marker });
    }
  }, [runtime, puntos, t]);

  // Selection changes styling only: keep the clicked marker's popup open.
  useEffect(() => {
    for (const { punto, marker } of pointMarkers.current) {
      const selected = punto.id === seleccionado;
      const marcado = !selected && punto.id === resaltado;
      const base = radioBase(punto);
      marker.setRadius(selected ? Math.max(14, base + 3) : marcado ? base + 2 : base);
      marker.setStyle(
        selected ? { color: "#3a2e2a", weight: 4 } : marcado ? { color: "#1e1916", weight: 3 } : { color: "#fff", weight: 2 },
      );
    }
  }, [runtime, puntos, t, seleccionado, resaltado]);

  // círculo de distancia (HU57)
  const circLat = circulo?.lat;
  const circLng = circulo?.lng;
  const circKm = circulo?.radioKm;
  useEffect(() => {
    if (!runtime) return;
    const { L, map } = runtime;
    capaCirculo.current?.remove();
    capaCirculo.current = null;
    if (circLat === undefined || circLng === undefined || circKm === undefined) return;
    capaCirculo.current = L.circle([circLat, circLng], {
      radius: circKm * 1000,
      color: "#1c2e27", weight: 2, dashArray: "6 6",
      fillColor: "#1c2e27", fillOpacity: 0.06,
      interactive: false,
    }).addTo(map);
  }, [runtime, circLat, circLng, circKm]);

  const espIzq = espacioLados?.izquierda ?? 0;
  const espDer = espacioLados?.derecha ?? 0;
  useEffect(() => {
    if (!runtime) return;
    const { map } = runtime;
    const bounds: [number, number][] = puntos.map(p => [p.lat, p.lng]);
    map.stop();
    if (centerLat !== undefined && centerLng !== undefined) {
      map.setView([centerLat, centerLng], zoom ?? 12, { animate: false });
    } else if (bounds.length) {
      map.fitBounds(
        bounds,
        espIzq || espDer
          ? { paddingTopLeft: [espIzq + 30, 30], paddingBottomRight: [espDer + 30, 30], maxZoom: 14, animate: false }
          : { padding: [30, 30], maxZoom: 14, animate: false },
      );
    } else {
      map.setView([4.625, -74.075], zoom ?? 12, { animate: false });
    }
  }, [runtime, puntos, centerLat, centerLng, zoom, espIzq, espDer]);
  return (
    <div
      ref={element}
      aria-label={t("mapRegion")}
      role="region"
      data-cy="location-map"
      className={`isolate bg-tan ${className ?? "h-80 w-full rounded-xl shadow md:h-96"}`}
    />
  );
}
