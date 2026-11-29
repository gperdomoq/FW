"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useFavoritos } from "@/hooks/useFavoritos";
import GuardarApartamento from "@/components/GuardarApartamento";
import { useTranslations } from "next-intl";
import type { Zona } from "@/services/zonas";
import { useApartamentos } from "@/hooks/useApartamentos";
import { useOpiniones, useOpinionesZona } from "@/hooks/useOpiniones";
import { nombreApartamento, resumenCalificaciones, precioCOP, normalizar } from "@/lib/vivienda";
import { coordenadasApartamento, coordenadasZona } from "@/lib/ubicaciones";
import MapaUbicaciones from "@/components/MapaUbicaciones";
import TarjetaZona from "@/components/TarjetaZona";
import { useConvenienciaZonas } from "@/hooks/useConvenienciaZonas";

export default function ExplorarUbicaciones({ zonas, locale, search }: { zonas: Zona[]; locale: string; search: string }) {
  const favoritos = useFavoritos();
  const t = useTranslations("Housing");
  const { apartamentos } = useApartamentos();
  const { opiniones } = useOpiniones();
  const { opiniones: deZonas } = useOpinionesZona();
  const conveniencia = useConvenienciaZonas(zonas);
  const ratings: Record<string, string> = {};
  for (const a of apartamentos) {
    const rating = resumenCalificaciones(opiniones.filter(o => o.apartamentoId === a.id));
    if (rating.average !== null) ratings[a.id] = `${rating.average.toFixed(1)} / 5`;
  }
  for (const z of zonas) {
    const rating = resumenCalificaciones(deZonas.filter(o => o.zonaId === z.id));
    if (rating.average !== null) ratings[`zona-${z.id}`] = `${rating.average.toFixed(1)} / 5`;
  }
  const visibles = useMemo(() => apartamentos.filter(a => normalizar(`${nombreApartamento(a, t)} ${a.localidad} ${a.direccion ?? ""}`).includes(normalizar(search))), [apartamentos, search, t]);
  const puntos = useMemo(() => [
    ...zonas.map((z) => ({ id: `zona-${z.id}`, nombre: z.nombre, tipo: "zona" as const, lat: coordenadasZona(z)[0], lng: coordenadasZona(z)[1], href: `/${locale}/zonas/${z.id}` })),
    ...visibles.map((a) => { const [lat, lng] = coordenadasApartamento(a, zonas); return { id: a.id, nombre: nombreApartamento(a, t), tipo: "apartamento" as const, lat, lng, href: `/${locale}/apartamentos/${a.id}` }; }),
  ], [zonas, visibles, locale, t]);
  return <>
    <section className="mt-6"><h2 className="sr-only">{t("zones")}</h2>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{zonas.map((z) => <li key={z.id}>
        <TarjetaZona zona={z} locale={locale} conveniencia={conveniencia[z.id]} calificacion={ratings[`zona-${z.id}`]} />
      </li>)}</ul>
    </section>
    <section className="mt-10">
      <h2 className="mb-3 text-2xl font-semibold">{t("mapHeading")}</h2>
      <p className="mb-3 text-sm">{t("mapLegend")}</p>
      <MapaUbicaciones puntos={puntos} />
    </section>
    <section className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-2xl font-semibold">{t("apartmentsHere")}</h2><Link href={`/${locale}/apartamentos`} className="text-forest underline">{t("browseApartments")}</Link></div>
      {visibles.length === 0 ? <p className="mt-4">{t("noneSearch")}</p> : <ul className="mt-4 grid gap-4 md:grid-cols-3">{visibles.map((a) => <li key={a.id} className="rounded-3xl border border-tan bg-paper-warm p-5">
        <Link href={`/${locale}/apartamentos/${a.id}`} className="text-xl font-semibold text-forest hover:underline">{nombreApartamento(a, t)}</Link>
        <p>{a.localidad} · {a.direccion?.replace(/^Sector /, t("addressPrefix"))}</p><p>{precioCOP(a.precio, locale)} · {t("bedrooms", {count: a.habitaciones})}</p>
        <p className="mt-2 font-medium">{ratings[a.id] ? `★ ${ratings[a.id]}` : t("noRating")}</p>
        <GuardarApartamento id={a.id} saved={favoritos.includes(a.id)} />
      </li>)}</ul>}
    </section>
    
  </>;
}