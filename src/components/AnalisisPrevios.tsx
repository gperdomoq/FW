"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatoFecha } from "@/lib/fechas";
import { getAnalisisPrevios, type AnalisisGuardado } from "@/services/analisis";

type Props = {
  userId: string;
  // cambia cada vez que se termina un cálculo, para volver a cargar la lista
  version: number;
};

// "Mis análisis anteriores" (HU28)
export default function AnalisisPrevios({ userId, version }: Props) {
  const t = useTranslations("Analisis");
  const locale = useLocale();
  const [analisis, setAnalisis] = useState<AnalisisGuardado[]>([]);

  useEffect(() => {
    getAnalisisPrevios(userId).then((a) => setAnalisis(a.slice(0, 20)));
  }, [userId, version]);


  return (
    <section aria-labelledby="previos-titulo" className="mt-10">
      <h2 id="previos-titulo" className="text-2xl font-semibold">{t("previosTitulo")}</h2>
      {analisis.length === 0 ? (
        <p className="mt-3" data-cy="previos-vacio">{t("previosVacio")}</p>
      ) : (
        <ul className="mt-4 divide-y divide-tan/60 rounded-xl bg-white shadow">
          {analisis.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm" data-cy="item-previo">
              <span className="font-semibold">{a.nombre}</span>
              <span>
                <strong>{t("puntaje", { valor: a.total })}</strong> · {t(`nivel.${a.nivel}`)}
              </span>
              <time dateTime={a.fecha} className="text-brown/70">{formatoFecha(a.fecha, locale)}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
