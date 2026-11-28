"use client";

import { useTranslations } from "next-intl";
import type { ResultadoZona } from "@/lib/analisis";

// Puntaje total + desglose por categoría.
// El número siempre va en texto; la barra es solo un apoyo visual.
export default function DesgloseAnalisis({ resultado }: { resultado: ResultadoZona }) {
  const t = useTranslations("Analisis");

  return (
    <div className="mt-4" data-cy="resultado-analisis">
      <div className="flex flex-wrap items-end gap-6 border-b border-tan pb-6">
        <p className="text-7xl font-semibold leading-none tracking-tight text-forest sm:text-8xl" data-cy="puntaje-total">
          {t("puntaje", { valor: resultado.total })}
        </p>
        <p className="mb-2 inline-flex rounded-full border border-tan bg-paper-subtle px-3 py-1 text-sm font-medium">
          {t(`nivel.${resultado.nivel}`)}
        </p>
      </div>

      <h3 className="mt-4 font-semibold">{t("desgloseTitulo")}</h3>
      <dl className="mt-2 space-y-3">
        {resultado.categorias.map((c) => (
          <div key={c.clave}>
            <dt className="flex justify-between text-sm">
              <span>{t(`categorias.${c.clave}`)} ({t("peso", { peso: c.peso })})</span>
            </dt>
            <dd className="flex items-center gap-3 text-sm">
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-tan/50" aria-hidden="true">
                <span className="block h-full rounded-full bg-forest" style={{ width: `${c.valor}%` }} />
              </span>
              <span className="w-14 text-right font-medium">{t("puntaje", { valor: c.valor })}</span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-brown/70">{t("explicacion")}</p>
    </div>
  );
}
