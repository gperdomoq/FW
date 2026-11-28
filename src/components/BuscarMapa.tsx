"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import { registrarEntrada } from "@/services/historial";
import { useZonas } from "@/hooks/useZonas";
import { useFiltrosMapa, coordenadas } from "@/hooks/useFiltrosMapa";
import { useConvenienciaZonas } from "@/hooks/useConvenienciaZonas";
import { nivelConveniencia } from "@/lib/analisis";
import { FILTROS_INDICADOR } from "@/lib/busquedaZonas";
import { dentroDeBogota } from "@/data/localidades";
import FiltroLugar from "@/components/FiltroLugar";
import MapaUbicaciones, { type PuntoMapa } from "@/components/MapaUbicaciones";
import FotoZona from "@/components/FotoZona";

// colores por nivel de conveniencia
const COLOR_NIVEL = { alto: "#2f6b4f", medio: "#9a5b12", bajo: "#b4413a" } as const;
const PUNTO_NIVEL = { alto: "bg-[#2f6b4f]", medio: "bg-[#9a5b12]", bajo: "bg-[#b4413a]" } as const;

type Pestana = "zonas" | "filtros";

// R07 — Búsqueda por mapa
export default function BuscarMapa({ zonaInicial }: { zonaInicial?: string }) {
  const t = useTranslations("Mapa");
  const locale = useLocale();
  const { user } = useAuth();
  const { zonas, loading, error } = useZonas();
  const f = useFiltrosMapa();
  const conveniencia = useConvenienciaZonas(zonas);
  const conPuntajes = Object.keys(conveniencia).length > 0;

  // zonaInicial viene de /mapa?zona=ID (botón "Ver en mapa" de las tarjetas)
  const [seleccionadaId, setSeleccionadaId] = useState<string | null>(zonaInicial ?? null);
  const [resaltadaId, setResaltadaId] = useState<string | null>(null);
  const [pestana, setPestana] = useState<Pestana>("zonas");
  const [modoMapa, setModoMapa] = useState(false);
  const [errorPunto, setErrorPunto] = useState("");
  const [pantallaGrande, setPantallaGrande] = useState(false);
  useEffect(() => {
    if (!window.matchMedia) return;
    const consulta = window.matchMedia("(min-width: 1024px)");
    const actualizar = () => setPantallaGrande(consulta.matches);
    actualizar();
    consulta.addEventListener("change", actualizar);
    return () => consulta.removeEventListener("change", actualizar);
  }, []);

  const { visibles, lugar, distancias } = f;

  const formatoPrecio = (n: number) =>
    `$${n.toLocaleString(locale === "en" ? "en-US" : "es-CO")}`;

  const filtrosActivos =
    (f.estrato ? 1 : 0) + (f.precioMax ? 1 : 0) + (lugar ? 1 : 0) +
    FILTROS_INDICADOR.filter((k) => f.minimos[k]).length;

  const puntos = useMemo(() => {
    const deZonas: PuntoMapa[] = visibles.map((z) => {
      const [lat, lng] = coordenadas(z);
      const puntaje = conveniencia[z.id];
      return {
        id: z.id, nombre: z.nombre, tipo: "zona", lat, lng, href: `/${locale}/zonas/${z.id}`,
        ...(puntaje !== undefined && { color: COLOR_NIVEL[nivelConveniencia(puntaje)], etiqueta: String(puntaje) }),
      };
    });
    // el lugar elegido también se ve en el mapa
    return lugar
      ? [...deZonas, { id: "lugar", nombre: lugar.nombre, tipo: "lugar" as const, lat: lugar.lat, lng: lugar.lng, href: "#panel-mapa" }]
      : deZonas;
  }, [visibles, locale, lugar, conveniencia]);

  const circulo = useMemo(
    () => (lugar ? { lat: lugar.lat, lng: lugar.lng, radioKm: Number(f.radioKm) } : null),
    [lugar, f.radioKm],
  );

  if (loading) return <p role="status" className="mx-auto max-w-7xl px-4 py-10">{t("cargando")}</p>;
  if (error || f.errorBusqueda) return <p role="alert" className="mx-auto max-w-7xl px-4 py-10 text-red-700">{t("errorCarga")}</p>;

  // si la zona seleccionada quedó fuera de los filtros, no se muestra
  const seleccionada = visibles.find((z) => z.id === seleccionadaId) ?? null;

  function seleccionar(id: string) {
    if (id === "lugar") return; // el punto del lugar no es una zona
    setSeleccionadaId(id);
    const zona = zonas.find((z) => z.id === id);
    // se guarda en el historial del usuario (R02 de Carolina)
    if (user && zona) void registrarEntrada({ type: "zona", label: t("historial", { nombre: zona.nombre }), href: `/${locale}/zonas/${zona.id}` });
  }

  // en "modo mapa", el clic en el mapa define el lugar
  function elegirPuntoEnMapa(lat: number, lng: number) {
    if (!dentroDeBogota(lat, lng)) {
      setErrorPunto(t("fueraDeBogota"));
      return;
    }
    setErrorPunto("");
    f.setLugar({ nombre: t("puntoElegido"), lat, lng });
    setModoMapa(false);
  }

  function limpiar() {
    f.limpiar();
    setModoMapa(false);
    setErrorPunto("");
  }

  const campo = "mt-1 w-full rounded-lg border border-tan bg-cream px-3 py-2";
  const pestanaClase = (activa: boolean) =>
    `flex-1 rounded-full px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
      activa ? "bg-forest text-cream" : "text-espresso-soft hover:bg-paper-subtle"
    }`;
  const flotante = "rounded-2xl border border-tan bg-paper-warm/95 shadow-lg backdrop-blur";

  return (
    <div className="relative flex flex-col gap-4 p-4 lg:block lg:h-[calc(100dvh-5rem)] lg:p-0">
      <header className={`${flotante} p-4 lg:absolute lg:left-4 lg:top-4 lg:z-10 lg:w-80`}>
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1 className="mt-1 text-2xl font-normal">
          {t("heroTitulo")} <span className="font-serif italic text-forest">{t("heroAcento")}</span>
        </h1>
        <p role="status" className="mt-1 text-sm font-semibold" data-cy="total-mapa">
          {t("total", { count: visibles.length })}
        </p>
        <p className="mt-2 text-xs text-espresso-soft">{t("instrucciones")}</p>
        <a href="#panel-mapa" className="sr-only focus:not-sr-only focus:mt-2 focus:inline-block focus:text-sm focus:text-forest focus:underline">
          {t("irResultados")}
        </a>

        {conPuntajes ? (
          <div className="mt-3 border-t border-tan pt-3" data-cy="leyenda-mapa">
            <p className="text-xs font-semibold">{t("leyendaTitulo")}</p>
            <ul className="mt-1 space-y-1 text-xs text-espresso-soft">
              {(["alto", "medio", "bajo"] as const).map((n) => (
                <li key={n} className="flex items-center gap-2">
                  <span aria-hidden="true" className={`h-3 w-3 rounded-full ${PUNTO_NIVEL[n]}`} />
                  {t(`leyenda.${n}`)}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-3 border-t border-tan pt-3 text-xs text-espresso-soft" data-cy="aviso-preferencias">
            {t("sinPreferencias")}{" "}
            <Link href={`/${locale}/preferencias`} className="text-forest underline">{t("irPreferencias")}</Link>
          </p>
        )}
      </header>

      <div className="relative h-[60vh] overflow-hidden rounded-2xl lg:absolute lg:inset-0 lg:h-auto lg:rounded-none mapa-completo">
        <MapaUbicaciones
          puntos={puntos}
          seleccionado={seleccionada?.id}
          onSelect={seleccionar}
          resaltado={resaltadaId}
          onHover={setResaltadaId}
          circulo={circulo}
          onPick={modoMapa ? elegirPuntoEnMapa : undefined}
          zoomRueda
          espacioLados={pantallaGrande ? { izquierda: 336, derecha: 416 } : undefined}
          className="h-full w-full"
        />
        {(modoMapa || errorPunto) && (
          <div className="pointer-events-none absolute inset-x-0 top-4 z-10 flex justify-center px-4">
            {modoMapa && <p role="status" className="rounded-full bg-forest px-4 py-2 text-sm text-cream shadow">{t("modoMapaAyuda")}</p>}
            {errorPunto && <p role="alert" className="rounded-full bg-white px-4 py-2 text-sm text-red-700 shadow">{errorPunto}</p>}
          </div>
        )}
        {visibles.length === 0 && (
          <p className={`${flotante} absolute left-1/2 top-1/2 z-10 w-72 -translate-x-1/2 -translate-y-1/2 p-4 text-center text-sm`} data-cy="mapa-vacio">
            {t("vacio")}{" "}
            <Link href={`/${locale}/zonas`} className="text-forest underline">{t("buscarTexto")}</Link>
          </p>
        )}
      </div>

      {/* Resumen de la zona seleccionada, anunciado al lector de pantalla */}
      <section
        aria-live="polite"
        aria-labelledby="zona-sel-titulo"
        className={`${flotante} overflow-hidden lg:absolute lg:bottom-4 lg:left-4 lg:z-10 lg:w-80`}
        data-cy="panel-zona"
      >
        {seleccionada ? (
          <>
            <FotoZona zona={seleccionada} className="h-28">
              <span className="text-xs text-tan">{seleccionada.localidad}</span>
              <h2 id="zona-sel-titulo" className="font-serif text-2xl">{seleccionada.nombre}</h2>
            </FotoZona>
            <div className="p-4">
              <dl className="grid grid-cols-3 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-espresso-soft">{t("estrato")}</dt>
                  <dd className="font-semibold">{seleccionada.estrato}</dd>
                </div>
                <div>
                  <dt className="text-xs text-espresso-soft">{t("precio")}</dt>
                  <dd className="font-semibold">{formatoPrecio(seleccionada.precioPromedio)}</dd>
                </div>
                {conveniencia[seleccionada.id] !== undefined && (
                  <div>
                    <dt className="text-xs text-espresso-soft">{t("conveniencia")}</dt>
                    <dd className="font-semibold">{conveniencia[seleccionada.id]}/100</dd>
                  </div>
                )}
              </dl>
              <Link href={`/${locale}/zonas/${seleccionada.id}`} className="btn-primario mt-4 w-full" data-cy="link-ver-zona">
                {t("verZona", { nombre: seleccionada.nombre })}
              </Link>
            </div>
          </>
        ) : (
          <h2 id="zona-sel-titulo" className="p-4 text-sm text-espresso-soft">{t("ningunaSeleccionada")}</h2>
        )}
      </section>

      {/* Panel derecho: zonas y filtros */}
      <aside
        id="panel-mapa"
        aria-label={t("panelTitulo")}
        className={`${flotante} flex max-h-[80vh] flex-col lg:absolute lg:bottom-4 lg:right-4 lg:top-4 lg:z-10 lg:max-h-none lg:w-[25rem]`}
      >
        <div role="tablist" aria-label={t("panelTitulo")} className="m-3 flex gap-1 rounded-full border border-tan bg-white p-1">
          <button
            type="button"
            role="tab"
            id="tab-zonas"
            aria-selected={pestana === "zonas"}
            aria-controls="tabpanel-zonas"
            onClick={() => setPestana("zonas")}
            className={pestanaClase(pestana === "zonas")}
            data-cy="tab-zonas"
          >
            {t("listaTitulo")} ({visibles.length})
          </button>
          <button
            type="button"
            role="tab"
            id="tab-filtros"
            aria-selected={pestana === "filtros"}
            aria-controls="tabpanel-filtros"
            onClick={() => setPestana("filtros")}
            className={pestanaClase(pestana === "filtros")}
            data-cy="tab-filtros"
          >
            {t("filtrosTitulo")}
            {filtrosActivos > 0 && (
              <>
                <span aria-hidden="true" className="ml-1">({filtrosActivos})</span>
                <span className="sr-only">{t("filtrosActivos", { count: filtrosActivos })}</span>
              </>
            )}
          </button>
        </div>

        <div
          role="tabpanel"
          id="tabpanel-zonas"
          aria-labelledby="tab-zonas"
          hidden={pestana !== "zonas"}
          className="min-h-0 flex-1 overflow-y-auto px-3 pb-3"
        >
          <ul className="space-y-2">
            {visibles.map((z) => {
              const activa = z.id === seleccionada?.id;
              const marcada = z.id === resaltadaId;
              const puntaje = conveniencia[z.id];
              const nivel = puntaje !== undefined ? nivelConveniencia(puntaje) : null;
              return (
                <li key={z.id}>
                  <button
                    type="button"
                    onClick={() => seleccionar(z.id)}
                    onMouseEnter={() => setResaltadaId(z.id)}
                    onMouseLeave={() => setResaltadaId(null)}
                    onFocus={() => setResaltadaId(z.id)}
                    onBlur={() => setResaltadaId(null)}
                    aria-pressed={activa}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors ${
                      activa ? "border-forest bg-forest-tint" : marcada ? "border-forest bg-white" : "border-tan bg-white hover:border-forest"
                    }`}
                    data-cy="item-zona-mapa"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${
                        nivel ? PUNTO_NIVEL[nivel] : "bg-[#b75f3b]"
                      }`}
                    >
                      {puntaje ?? ""}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">
                        {z.nombre}
                        {activa && <span className="font-normal text-forest"> · {t("seleccionadaMarca")}</span>}
                      </span>
                      <span className="block text-xs text-espresso-soft">{t("resumenCorto", { estrato: z.estrato, precio: formatoPrecio(z.precioPromedio) })}</span>
                      {nivel && (
                        <span className="block text-xs text-espresso-soft" data-cy="conveniencia-zona">
                          {t("convenienciaItem", { valor: puntaje, nivel: t(`nivel.${nivel}`) })}
                        </span>
                      )}
                      {distancias[z.id] !== undefined && <span className="block text-xs text-forest" data-cy="distancia-zona">{t("aDistancia", { km: distancias[z.id].toFixed(1) })}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div
          role="tabpanel"
          id="tabpanel-filtros"
          aria-labelledby="tab-filtros"
          hidden={pestana !== "filtros"}
          className="min-h-0 flex-1 overflow-y-auto px-4 pb-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="filtro-estrato" className="block text-sm font-semibold">{t("estrato")}</label>
              <select id="filtro-estrato" value={f.estrato} onChange={(e) => f.setEstrato(e.target.value)} className={campo} data-cy="filtro-estrato">
                <option value="">{t("todos")}</option>
                {["1", "2", "3", "4", "5", "6"].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="filtro-precio" className="block text-sm font-semibold">{t("precioMax")}</label>
              <input
                id="filtro-precio"
                type="number"
                min="0"
                value={f.precioMax}
                onChange={(e) => f.setPrecioMax(e.target.value)}
                placeholder={t("precioEjemplo")}
                className={campo}
                data-cy="filtro-precio"
              />
            </div>
          </div>

          {/* Mínimos por indicador */}
          <fieldset className="mt-4">
            <legend className="text-sm font-semibold">{t("minimosTitulo")}</legend>
            <div className="mt-2 grid gap-3">
              {FILTROS_INDICADOR.map((k) => (
                <div key={k}>
                  <label htmlFor={`filtro-${k}`} className="block text-sm">{t(`filtros.${k}`)}</label>
                  <select
                    id={`filtro-${k}`}
                    value={f.minimos[k]}
                    onChange={(e) => f.setMinimos({ ...f.minimos, [k]: e.target.value })}
                    className={campo}
                    data-cy={`filtro-${k}`}
                  >
                    <option value="">{t("cualquiera")}</option>
                    <option value="60">{t("bueno")}</option>
                    <option value="80">{t("muyBueno")}</option>
                  </select>
                </div>
              ))}
            </div>
          </fieldset>

          <FiltroLugar
            lugar={lugar}
            onLugar={f.setLugar}
            radioKm={f.radioKm}
            onRadioKm={f.setRadioKm}
            modoMapa={modoMapa}
            onModoMapa={setModoMapa}
          />

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-tan pt-4">
            <button type="button" onClick={limpiar} className="text-sm text-forest underline" data-cy="btn-limpiar-filtros">
              {t("limpiarFiltros")}
            </button>
            <button type="button" onClick={() => setPestana("zonas")} className="btn-primario" data-cy="btn-ver-resultados">
              {t("verResultados", { count: visibles.length })}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
