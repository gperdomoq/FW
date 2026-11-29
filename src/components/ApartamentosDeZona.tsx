"use client";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { Apartamento } from "@/lib/storage";
import type { Zona } from "@/services/zonas";
import { useOpiniones } from "@/hooks/useOpiniones";
import { nombreApartamento, precioCOP, resumenCalificaciones } from "@/lib/vivienda";
import { useFavoritos } from "@/hooks/useFavoritos";
import GuardarApartamento from "./GuardarApartamento";
export default function ApartamentosDeZona({ zona, apartamentos }: { zona: Zona; apartamentos: Apartamento[] }) {
  const favoritos = useFavoritos();
  const locale = useLocale();
  const t = useTranslations("Housing");
  const { opiniones } = useOpiniones();
  return <section className="mt-6" data-cy="zone-apartments"><h2 className="text-xl font-semibold">{t("apartmentsInZone", { name: zona.nombre })}</h2>{apartamentos.length ? <ul className="mt-3 grid gap-3 md:grid-cols-2">{apartamentos.map(a => {
    const rating = resumenCalificaciones(opiniones.filter(o => o.apartamentoId === a.id));
    return <li key={a.id} className="tarjeta p-4"><Link href={`/${locale}/apartamentos/${a.id}`} className="font-semibold text-forest underline">{nombreApartamento(a, t)}</Link><p>{a.direccion?.replace(/^Sector /, t("addressPrefix"))}</p><p>{precioCOP(a.precio, locale)} · {rating.average !== null ? `${rating.average.toFixed(1)} / 5` : t("noRating")}</p><GuardarApartamento id={a.id} saved={favoritos.includes(a.id)} /></li>;
  })}</ul> : <p className="mt-2">{t("noneInZone")}</p>}</section>;
}
