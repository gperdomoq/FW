"use client";

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import FotoApartamento from "@/components/FotoApartamento";
import { useFavoritos } from "@/hooks/useFavoritos";
import GuardarApartamento from "@/components/GuardarApartamento";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

import { useAuth } from "@/lib/auth-context";
import { registrarEntrada } from "@/services/historial";
import { useApartamentos } from "@/hooks/useApartamentos";
import { useOpiniones } from "@/hooks/useOpiniones";
import { useZonasVivienda as useZonas } from "@/hooks/useApartamentos";
import Opiniones from "@/components/Opiniones";
import { nombreApartamento, descripcionApartamento, perteneceAZona, precioCOP } from "@/lib/vivienda";
import MapaUbicaciones from "@/components/MapaUbicaciones";

import { coordenadasApartamento } from "@/lib/ubicaciones";

export default function ApartamentoDetailPage() {
  const favoritos = useFavoritos();
  const { id } = useParams<{ id: string }>();
  const locale = useLocale();
  const t = useTranslations("Housing");
  const { user } = useAuth();
  const { apartamentos, loading, error } = useApartamentos();
  const { opiniones: todas, loading: reviewsLoading, error: reviewsError } = useOpiniones();
  const { zonas } = useZonas();
  const apartamento = apartamentos.find(a => a.id === id);
  const opiniones = todas.filter(o => o.apartamentoId === id);

  // Registra en el historial (R03 de Carolina) que el usuario visitó este
  // apartamento desde su "más información" — una sola vez por montaje.
  const yaRegistrado = useRef(false);
  useEffect(() => {
    if (!user || !apartamento || yaRegistrado.current) return;
    yaRegistrado.current = true;
    Promise.resolve().then(() => {
      void registrarEntrada({
        type: "apartamento",
        label: t("historialVisita", { nombre: nombreApartamento(apartamento, t) }),
        href: `/${locale}/apartamentos/${apartamento.id}`,
      });
    });
  }, [user, apartamento, locale, t]);

  const point = useMemo(() => {
    if (!apartamento) return [];
    const [lat, lng] = coordenadasApartamento(apartamento, zonas);
    return [{ id: apartamento.id, nombre: nombreApartamento(apartamento, t), tipo: "apartamento" as const, lat, lng, href: `/${locale}/apartamentos/${id}` }];
  }, [apartamento, locale, id, t, zonas]);

  if (loading) return <p className="px-8 py-10">{t("loading")}</p>;
  if (error) return <p role="alert" className="p-8">{t("loadError")}</p>;
  if (!apartamento) return <p className="px-8 py-10">{t("notFound")} <Link href={`/${locale}/apartamentos`} className="underline">{t("backApartments")}</Link></p>;

  const { lat, lng } = point[0];
  const zona = zonas.find(z => perteneceAZona(apartamento, z));

  return <div className="mx-auto max-w-3xl px-6 py-10 text-brown">
    <Link href={`/${locale}/apartamentos`} className="underline">← {t("backApartments")}</Link>
    <h1 className="mt-5 text-5xl font-normal">{nombreApartamento(apartamento, t)}</h1>
    <p className="mt-2">{apartamento.localidad} · {precioCOP(apartamento.precio, locale)} · {t("bedrooms", {count: apartamento.habitaciones})} · {apartamento.area} m²</p>
    <FotoApartamento key={apartamento.imagen ?? "empty"} src={apartamento.imagen} nombre={nombreApartamento(apartamento, t)} />
    <GuardarApartamento id={apartamento.id} saved={favoritos.includes(apartamento.id)} />
    {apartamento.direccion && <p className="mt-1">{apartamento.direccion.replace(/^Sector /, t("addressPrefix"))}</p>}
    {zona && <Link className="mt-3 block text-forest underline" href={`/${locale}/zonas/${zona.id}?origen=vivienda#opiniones-zona`}>{t("viewZone")}</Link>}
    <section className="mt-5"><h2 className="mb-2 text-2xl font-semibold">{t("locationBogota")}</h2><MapaUbicaciones puntos={point} centro={[lat, lng]} zoom={15} /><p className="mt-2 text-sm">{apartamento.lat === undefined ? t("approxDetail") : t("chosenDetail")}</p></section>
    <p className="mt-5 tarjeta p-5">{descripcionApartamento(apartamento, t)}</p>
    <Opiniones id={id} opiniones={opiniones} loading={reviewsLoading} error={reviewsError} />
  </div>;
}
