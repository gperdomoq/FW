"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { SlidersHorizontal, X } from "lucide-react";
import { localidades } from "@/data/localidades";
import { useZonas } from "@/hooks/useZonas";
import {
  FILTROS_INDICADOR,
  hayFiltrosActivos,
  MINIMOS_VACIOS,
  type CriteriosBusquedaZonas,
  type FiltroIndicador,
  type OrdenZonas,
} from "@/lib/busquedaZonas";

import { useAuth } from "@/lib/auth-context";
import { registrarEntrada } from "@/services/historial";

const ORDENES: OrdenZonas[] = ["relevancia", "precioAsc", "precioDesc", "puntaje", "likes"];

function paramMinimo(filtro: FiltroIndicador): string {
  return `min${filtro.charAt(0).toUpperCase()}${filtro.slice(1)}`;
}

// Búsqueda de zonas por entrada
export default function BuscarZonas({ criterios }: { criterios: CriteriosBusquedaZonas }) {
  const t = useTranslations("Zonas");
  const tMapa = useTranslations("Mapa");
  const locale = useLocale();
  const router = useRouter();
  const { zonas } = useZonas();

  const { user } = useAuth();

  const [texto, setTexto] = useState(criterios.texto);
  const [localidad, setLocalidad] = useState(criterios.localidad);
  const [estrato, setEstrato] = useState(criterios.estrato);
  const [precioMax, setPrecioMax] = useState(criterios.precioMax === null ? "" : String(criterios.precioMax));
  const [minimos, setMinimos] = useState(criterios.minimos);
  const [orden, setOrden] = useState<OrdenZonas>(criterios.orden);

  // Panel lateral de filtros
  const [panelAbierto, setPanelAbierto] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const botonFiltrosRef = useRef<HTMLButtonElement>(null);
  const cantidadFiltros =
    [localidad, estrato, precioMax].filter(Boolean).length +
    FILTROS_INDICADOR.filter((f) => minimos[f]).length +
    (orden !== "relevancia" ? 1 : 0);

  // al abrir: foco en el panel y cierre con Escape; al cerrar: el foco vuelve al botón
  useEffect(() => {
    if (!panelAbierto) return;
    panelRef.current?.focus();
    const boton = botonFiltrosRef.current;
    function alPresionar(e: KeyboardEvent) {
      if (e.key === "Escape") setPanelAbierto(false);
    }
    document.addEventListener("keydown", alPresionar);
    return () => {
      document.removeEventListener("keydown", alPresionar);
      boton?.focus();
    };
  }, [panelAbierto]);

  // Autocompletar
  const [sugerenciasAbiertas, setSugerenciasAbiertas] = useState(false);
  const [indiceActivo, setIndiceActivo] = useState(-1);
  const cajaRef = useRef<HTMLDivElement>(null);

  const sugerencias =
    texto.trim().length > 0
      ? zonas
          .filter(
            (z) =>
              z.nombre.toLowerCase().includes(texto.trim().toLowerCase()) ||
              z.localidad.toLowerCase().includes(texto.trim().toLowerCase()),
          )
          .slice(0, 5)
      : [];

  useEffect(() => {
    if (!sugerenciasAbiertas) return;
    function alHacerClicAfuera(e: MouseEvent) {
      if (cajaRef.current && !cajaRef.current.contains(e.target as Node)) setSugerenciasAbiertas(false);
    }
    document.addEventListener("mousedown", alHacerClicAfuera);
    return () => document.removeEventListener("mousedown", alHacerClicAfuera);
  }, [sugerenciasAbiertas]);

  function elegirSugerencia(nombre: string) {
    setTexto(nombre);
    setSugerenciasAbiertas(false);
    setIndiceActivo(-1);
    const destino = `/${locale}/zonas?search=${encodeURIComponent(nombre)}`;
    // queda en el historial como búsqueda
    if (user) void registrarEntrada({ type: "busqueda", label: nombre, href: destino });
    router.push(destino);
  }

  function alPresionarTecla(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!sugerenciasAbiertas || sugerencias.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndiceActivo((i) => (i + 1) % sugerencias.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndiceActivo((i) => (i <= 0 ? sugerencias.length - 1 : i - 1));
    } else if (e.key === "Enter" && indiceActivo >= 0) {
      e.preventDefault();
      elegirSugerencia(sugerencias[indiceActivo].nombre);
    } else if (e.key === "Escape") {
      setSugerenciasAbiertas(false);
    }
  }

  function buscar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (texto.trim()) params.set("search", texto.trim());
    if (localidad) params.set("localidad", localidad);
    if (estrato) params.set("estrato", estrato);
    if (precioMax) params.set("precioMax", precioMax);
    for (const f of FILTROS_INDICADOR) {
      if (minimos[f]) params.set(paramMinimo(f), minimos[f]);
    }
    if (orden !== "relevancia") params.set("orden", orden);
    setPanelAbierto(false);

    const query = params.toString();
    const destino = `/${locale}/zonas${query ? `?${query}` : ""}`;
    // solo se guarda si buscó algo; si no hay texto, se usa un nombre genérico
    if (user && query) {
      void registrarEntrada({
        type: "busqueda",
        label: texto.trim() || t("busquedaConFiltros"),
        href: destino,
      });
    }
    router.push(destino);


    
  }

  function limpiar() {
    setTexto("");
    setLocalidad("");
    setEstrato("");
    setPrecioMax("");
    setMinimos(MINIMOS_VACIOS);
    setOrden("relevancia");
    setPanelAbierto(false);
    router.push(`/${locale}/zonas`);
  }

  return (
    <form onSubmit={buscar} role="search" className="tarjeta mt-8 p-5 sm:p-6">
      <label htmlFor="buscar-zonas" className="block font-semibold">
        {t("buscarLabel")}
      </label>
      <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-start">
        <div ref={cajaRef} className="relative flex-1">
        <input
          id="buscar-zonas"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setSugerenciasAbiertas(true);
            setIndiceActivo(-1);
          }}
          onFocus={() => setSugerenciasAbiertas(true)}
          onKeyDown={alPresionarTecla}
          placeholder={t("buscarPlaceholder")}
          className="w-full rounded-full border border-tan bg-cream px-4 py-3"
          data-cy="input-buscar-zonas"
          role="combobox"
          aria-expanded={sugerenciasAbiertas && sugerencias.length > 0}
          aria-controls="sugerencias-zonas"
          aria-autocomplete="list"
          autoComplete="off"
        />
        {sugerenciasAbiertas && sugerencias.length > 0 && (
          <ul
            id="sugerencias-zonas"
            role="listbox"
            className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-tan bg-white shadow-lg"
            data-cy="sugerencias-zonas"
          >
            {sugerencias.map((z, i) => (
              <li key={z.id} role="option" aria-selected={i === indiceActivo}>
                <button
                  type="button"
                  onClick={() => elegirSugerencia(z.nombre)}
                  className={`block w-full px-3 py-2 text-left text-sm ${
                    i === indiceActivo ? "bg-tan/30" : "hover:bg-tan/10"
                  }`}
                  data-cy="sugerencia-zona"
                >
                  <span className="font-medium text-brown">{z.nombre}</span>
                  <span className="text-brown/60"> · {z.localidad}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
        <div className="flex gap-2">
          <button
            ref={botonFiltrosRef}
            type="button"
            onClick={() => setPanelAbierto(true)}
            aria-haspopup="dialog"
            aria-expanded={panelAbierto}
            className="btn-secundario"
            data-cy="btn-filtros"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            {t("filtrosBoton")}
            {cantidadFiltros > 0 && (
              <span className="rounded-full bg-forest px-2 py-0.5 text-xs text-white" data-cy="cantidad-filtros">
                {cantidadFiltros}
              </span>
            )}
          </button>
          <button type="submit" className="btn-primario" data-cy="btn-buscar-zonas">
            {t("buscarBoton")}
          </button>
        </div>
      </div>
      {hayFiltrosActivos(criterios) && (
        <button type="button" onClick={limpiar} className="mt-3 text-sm font-medium text-forest underline" data-cy="btn-limpiar-filtros">
          {t("limpiarFiltros")}
        </button>
      )}

      {/* Panel lateral con todos los filtros: se desplaza por dentro */}
      {panelAbierto && (
        <div className="fixed inset-0 z-50 flex justify-end bg-brown/40" onClick={() => setPanelAbierto(false)}>
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-filtros"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col bg-paper-warm outline-none"
            data-cy="panel-filtros"
          >
            <div className="flex items-center justify-between border-b border-tan px-6 py-5">
              <h2 id="titulo-filtros" className="flex items-center gap-2 text-xl font-medium">
                <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
                {t("filtrosBoton")}
              </h2>
              <button type="button" onClick={() => setPanelAbierto(false)} aria-label={t("cerrarFiltros")} className="rounded-full p-2 hover:bg-paper-subtle" data-cy="btn-cerrar-filtros">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="grid gap-4">
            <div>
              <label htmlFor="filtro-localidad" className="block font-semibold">{t("filtroLocalidad")}</label>
              <select
                id="filtro-localidad"
                value={localidad}
                onChange={(e) => setLocalidad(e.target.value)}
                className="mt-1 w-full rounded-lg border border-tan bg-cream px-3 py-2"
                data-cy="filtro-localidad"
              >
                <option value="">{t("todasLocalidades")}</option>
                {localidades.map((l) => (
                  <option key={l.nombre} value={l.nombre}>{l.nombre}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filtro-estrato" className="block font-semibold">{tMapa("estrato")}</label>
              <select
                id="filtro-estrato"
                value={estrato}
                onChange={(e) => setEstrato(e.target.value)}
                className="mt-1 w-full rounded-lg border border-tan bg-cream px-3 py-2"
                data-cy="filtro-estrato"
              >
                <option value="">{tMapa("todos")}</option>
                {["1", "2", "3", "4", "5", "6"].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filtro-precio-max" className="block font-semibold">{t("filtroPrecioMax")}</label>
              <input
                id="filtro-precio-max"
                type="number"
                min={0}
                value={precioMax}
                onChange={(e) => setPrecioMax(e.target.value)}
                placeholder={tMapa("precioEjemplo")}
                className="mt-1 w-full rounded-lg border border-tan bg-cream px-3 py-2"
                data-cy="filtro-precio-max"
              />
            </div>

            <div>
              <label htmlFor="filtro-orden" className="block font-semibold">{t("filtroOrden")}</label>
              <select
                id="filtro-orden"
                value={orden}
                onChange={(e) => setOrden(e.target.value as OrdenZonas)}
                className="mt-1 w-full rounded-lg border border-tan bg-cream px-3 py-2"
                data-cy="filtro-orden"
              >
                {ORDENES.map((o) => (
                  <option key={o} value={o}>{t(`orden.${o}`)}</option>
                ))}
              </select>
            </div>
          </div>

          <fieldset className="mt-5">
            <legend className="font-semibold">{tMapa("minimosTitulo")}</legend>
            <div className="mt-2 grid gap-4">
              {FILTROS_INDICADOR.map((f) => (
                <div key={f}>
                  <label htmlFor={`filtro-min-${f}`} className="block text-sm">{tMapa(`filtros.${f}`)}</label>
                  <select
                    id={`filtro-min-${f}`}
                    value={minimos[f]}
                    onChange={(e) => setMinimos({ ...minimos, [f]: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-tan bg-cream px-3 py-2"
                    data-cy={`filtro-min-${f}`}
                  >
                    <option value="">{tMapa("cualquiera")}</option>
                    <option value="60">{tMapa("bueno")}</option>
                    <option value="80">{tMapa("muyBueno")}</option>
                  </select>
                </div>
              ))}
            </div>
          </fieldset>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-tan px-6 py-4">
              <button type="button" onClick={limpiar} className="text-sm font-semibold text-forest underline">
                {t("limpiarFiltros")}
              </button>
              <button type="submit" className="btn-primario" data-cy="btn-aplicar-filtros">
                {t("aplicarFiltros")}
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}