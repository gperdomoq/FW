"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, Star } from "lucide-react";
import FotoZona from "@/components/FotoZona";
import { precioCOP } from "@/lib/vivienda";
import type { Zona } from "@/services/zonas";

const INDICADORES = ["transporte", "seguridad", "servicios"] as const;

type Props = {
  zona: Zona;
  locale: string;
  // puntaje de conveniencia para el usuario (si tiene sesión y preferencias)
  conveniencia?: number;
  // calificación promedio de otros usuarios, ej. "4.0 / 5"
  calificacion?: string;
};

// Tarjeta de una zona en el listado de /zonas (HU16)
export default function TarjetaZona({ zona, locale, conveniencia, calificacion }: Props) {
  const t = useTranslations("Zonas");
  const h = useTranslations("Housing");
  const d = useTranslations("Datos");

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-tan bg-paper-warm transition-transform hover:-translate-y-0.5">
      <FotoZona zona={zona} className="h-48">
        {conveniencia !== undefined && (
          <span
            className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-paper-warm px-3 py-1.5 text-xs font-bold text-forest"
            aria-label={t("convenienciaAria", { valor: conveniencia })}
          >
            <Star className="h-3.5 w-3.5" aria-hidden="true" />
            {t("convenienciaCorta", { valor: conveniencia })}
          </span>
        )}
      </FotoZona>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-espresso-soft">
          {zona.localidad} · {h("stratum")} {zona.estrato}
        </p>
        <h3 className="mt-1.5 text-xl font-medium tracking-tight">
          <Link href={`/${locale}/zonas/${zona.id}`} className="hover:underline">{zona.nombre}</Link>
        </h3>
        <p className="mt-1 text-sm text-espresso-soft">
          {t("arriendosDesde")} <strong className="font-semibold text-brown">{precioCOP(zona.precioPromedio, locale)}</strong> {h("perMonth")}
        </p>

        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={t("indicadores")}>
          {INDICADORES.map((i) => zona[i] !== undefined && (
            <li key={i} className="rounded-full border border-tan bg-paper-subtle px-2.5 py-1 text-xs text-espresso-soft">
              {d(`indicadores.${i}`)} <strong className="font-semibold text-brown">{zona[i]}</strong>
            </li>
          ))}
        </ul>

        <p className="mb-4 mt-3 text-xs text-espresso-soft">
          {calificacion ? h("zoneReviews", { rating: calificacion }) : h("noZoneReviews")} ·{" "}
          <Link className="text-forest underline" href={`/${locale}/zonas/${zona.id}#opiniones-zona`}>{h("rateZone")}</Link>
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-tan pt-4 text-sm font-semibold">
          <Link href={`/${locale}/zonas/${zona.id}#analisis`} className="inline-flex items-center gap-1.5 text-forest hover:underline">
            {t("verAnalisis")}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href={`/${locale}/mapa?zona=${zona.id}`} className="text-espresso-soft hover:text-forest hover:underline">
            {t("verMapa")}
          </Link>
        </div>
      </div>
    </article>
  );
}
