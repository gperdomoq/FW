"use client";

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";

import { useParams, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";


import { useAuth } from "@/lib/auth-context";
import { registrarEntrada } from "@/services/historial";
import { useDatosVivienda } from "@/hooks/useDatosVivienda";
import { getZonasVivienda } from "@/services/vivienda";
import { getZonas } from "@/services/zonas";
import { useApartamentos } from "@/hooks/useApartamentos";
import { useOpinionesZona } from "@/hooks/useOpiniones";
import OpinionesZona from "@/components/OpinionesZona";
import ApartamentosDeZona from "@/components/ApartamentosDeZona";
import { perteneceAZona, nombreApartamento, resumenCalificaciones, precioCOP } from "@/lib/vivienda";
import MapaUbicaciones from "@/components/MapaUbicaciones";
import FotoZona from "@/components/FotoZona";
import AccionesZona from "@/components/AccionesZona";
import AnalisisZona from "@/components/AnalisisZona";
import { coordenadasApartamento, coordenadasZona } from "@/lib/ubicaciones";

export default function ZonaDetailPage() {
  const { user } = useAuth();
  const tAlertas = useTranslations("Alertas");
  const tForo = useTranslations("Foro");
  const locale = useLocale();
  const t = useTranslations("ZonaDetalle");
  const h = useTranslations("Housing");
  const { id } = useParams<{ id: string }>();

  const desdeVivienda = useSearchParams().get("origen") === "vivienda";
  const { data: listado, loading, error } = useDatosVivienda(desdeVivienda ? getZonasVivienda : getZonas);
  const zonas = listado ?? [];
  const zona = zonas.find(z => z.id === id);
  const { apartamentos } = useApartamentos();
  const { opiniones: todas } = useOpinionesZona();
  const opiniones = todas.filter(o => o.zonaId === id);
  const enZona = useMemo(() => zona ? apartamentos.filter(a => perteneceAZona(a, zona)) : [], [apartamentos, zona]);
  const points = useMemo(() => {
    if (!zona) return [];
    const [lat, lng] = coordenadasZona(zona);
    return [
      { id: `zona-${zona.id}`, nombre: zona.nombre, tipo: "zona" as const, lat, lng, href: `/${locale}/zonas/${zona.id}` },
      ...enZona.map((a) => { const [lat, lng] = coordenadasApartamento(a, zonas); return { id: a.id, nombre: nombreApartamento(a, h), tipo: "apartamento" as const, lat, lng, href: `/${locale}/apartamentos/${a.id}` }; }),
    ];
  }, [zona, enZona, locale, h, zonas]);

  // Registra en el historial (R03 de Carolina) que el usuario visitó esta
  // zona desde su "más información" — una sola vez por montaje de la
  // página, con un link de vuelta a esta misma zona.
  const yaRegistrado = useRef(false);
  useEffect(() => {
    if (!user || !zona || yaRegistrado.current) return;
    yaRegistrado.current = true;
    Promise.resolve().then(() => {
      void registrarEntrada({
        type: "zona",
        label: t("historialVisita", { nombre: zona.nombre }),
        href: `/${locale}/zonas/${zona.id}`,
      });
    });
  }, [user, zona, locale, t]);

  if (loading) {
    return <p className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">{t("cargando")}</p>;
  }
  if (error) return <p role="alert" className="p-8">{h("loadError")}</p>;
  if (!zona) {
    return <p className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">{t("noExiste")}</p>;
  }

  const summary = resumenCalificaciones(opiniones);
  const rating = summary.average !== null ? h("reviewCount", { rating: summary.average.toFixed(1), count: summary.count }) : h("noOpinionsYet");

  return (
    <article className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <Link href={`/${locale}/zonas`} className="hover:underline">
        ← {t("volver")}
      </Link>

      <FotoZona zona={zona} className="mt-4 h-64 rounded-3xl sm:h-80">
        <p className="text-sm text-tan">{zona.localidad} · {t("estrato")} {zona.estrato}</p>
        <h1 className="font-serif text-5xl text-white sm:text-6xl">{zona.nombre}</h1>
      </FotoZona>
      {!desdeVivienda && <AccionesZona zona={zona} />}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {user && (
          <Link
            href={`/${locale}/alertas/nueva?zonaId=${zona.id}`}
            className="text-sm font-medium text-forest underline"
            data-cy="link-crear-alerta"
          >
            {tAlertas("crearParaZona")}
          </Link>
        )}
        <Link
          href={`/${locale}/foro?zonaId=${zona.id}`}
          className="text-sm font-medium text-forest underline"
          data-cy="link-ver-foro-zona"
        >
          {tForo("verForoZona")}
        </Link>
      </div>
      <AnalisisZona zona={zona} />
      <p className="mt-3 font-semibold">{h("zoneRating")}: {rating}</p>
      <a href="#opiniones-zona" className="mt-3 btn-primario">{h("rateZone")}</a>
      <section className="mt-6"><h2 className="mb-2 text-2xl font-semibold">{h("zoneMapHeading", {name: zona.nombre})}</h2><MapaUbicaciones puntos={points} /><p className="mt-2 text-sm">{h("zoneMapTip")}</p></section>
      <ApartamentosDeZona zona={zona} apartamentos={enZona} />

      <section className="mt-6 tarjeta p-6">
        <h2 className="text-2xl font-semibold">{t("descripcion")}</h2>
        <p className="mt-2">{zona.descripcion}</p>
        <dl className="mt-4 grid grid-cols-2 gap-2">
          <dt className="font-semibold">{t("precio")}</dt>
          <dd>{precioCOP(zona.precioPromedio, locale)}</dd>
          <dt className="font-semibold">{t("estrato")}</dt>
          <dd>{zona.estrato}</dd>
          <dt className="font-semibold">{h("zoneRating")}</dt>
          <dd>{rating}</dd>
        </dl>
      </section>

      <OpinionesZona zonaId={id} />
    </article>
  );
}
