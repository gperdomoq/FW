"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import { useFavoritos } from "@/hooks/useFavoritos";
import { useApartamentos } from "@/hooks/useApartamentos";
import { useOpiniones } from "@/hooks/useOpiniones";
import { nombreApartamento, precioCOP, resumenCalificaciones } from "@/lib/vivienda";
import ComparacionesGuardadas from "@/components/ComparacionesGuardadas";
import GuardarApartamento from "@/components/GuardarApartamento";

export default function GuardadosPage() {
  const t = useTranslations("Housing");
  const locale = useLocale();
  const { user, loading } = useAuth();
  const ids = useFavoritos();
  const { apartamentos, loading: apartmentsLoading } = useApartamentos();
  const { opiniones } = useOpiniones();
  const apartments = apartamentos.filter((a) => ids.includes(a.id));
  if (loading || apartmentsLoading) return <p className="p-8">{t("loading")}</p>;
  return <div className="mx-auto max-w-6xl px-6 py-10">
    <h1 className="text-5xl font-normal">{t("savedApartments")}</h1>
    <p className="mt-3">{t("savedIntro")}</p>
    {!user ? <Link className="mt-5 inline-block underline" href={`/${locale}/login`}>{t("loginToSave")}</Link> : <>
      <p className="mt-4" role="status">{apartments.length ? t("savedCount", {count: apartments.length}) : t("savedEmpty")}</p>
      <ul className="mt-5 grid gap-4 md:grid-cols-3">{apartments.map((a) => {
        const rating = resumenCalificaciones(opiniones.filter((o) => o.apartamentoId === a.id));
        return <li key={a.id} className="tarjeta p-5">
          <Link className="text-xl font-semibold text-forest underline" href={`/${locale}/apartamentos/${a.id}`}>{nombreApartamento(a, t)}</Link>
          <p className="mt-2">{a.localidad} · {a.direccion}</p>
          <p>{precioCOP(a.precio, locale)} · {t("bedrooms", {count: a.habitaciones})}</p>
          <p className="mt-2">{rating.average !== null ? t("reviewCount", {rating: rating.average.toFixed(1), count: rating.count}) : t("noRating")}</p>
          <GuardarApartamento id={a.id} saved={ids.includes(a.id)} />
        </li>;
      })}</ul>
      <ComparacionesGuardadas />
    </>}
    <Link href={`/${locale}/apartamentos`} className="mt-6 inline-block font-semibold text-forest underline">{t("browseApartments")}</Link>
  </div>;
}
