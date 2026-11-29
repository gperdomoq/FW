"use client";

import { useTranslations } from "next-intl";
import { useBusquedaZonas } from "@/hooks/useBusquedaZonas";
import ExplorarUbicaciones from "@/components/ExplorarUbicaciones";
import { ordenarZonas, type CriteriosBusquedaZonas } from "@/lib/busquedaZonas";

type Props = {
  locale: string;
  criterios: CriteriosBusquedaZonas;
};

// Lista de zonas que cumplen la búsqueda (R06). El back las filtra; el orden se aplica aquí.
export default function ListaZonas({ locale, criterios }: Props) {
  const t = useTranslations("Zonas");
  const { zonas, loading, error } = useBusquedaZonas(criterios);

  if (loading) {
    return <p role="status" className="mt-6">{t("cargando")}</p>;
  }
  if (error) {
    return <p role="alert" className="mt-6 text-red-700">{t("errorCarga")}</p>;
  }

  const filtradas = ordenarZonas(zonas, criterios.orden);

  return (
    <>
      <div className="mt-12 flex items-end justify-between gap-4 border-b border-tan pb-4">
        <p role="status" className="text-2xl font-medium tracking-tight text-brown" data-cy="total-zonas">
          {t("total", { count: filtradas.length })}
        </p>
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-espresso-soft">{t("ubicacion")}</span>
      </div>
      {filtradas.length === 0 && (
        <p className="mt-2 text-brown/70" data-cy="zonas-vacio">
          {t("vacio")}
        </p>
      )}
      <ExplorarUbicaciones zonas={filtradas} locale={locale} search={criterios.texto} />
    </>
  );
}
