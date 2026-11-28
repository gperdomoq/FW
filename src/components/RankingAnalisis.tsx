"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useAnalisis } from "@/hooks/useAnalisis";
import { useZonas } from "@/hooks/useZonas";
import AvisoAnalisis from "@/components/AvisoAnalisis";
import ControlesAnalisis from "@/components/ControlesAnalisis";
import CambioAnalisis from "@/components/CambioAnalisis";
import AnalisisPrevios from "@/components/AnalisisPrevios";
import DesgloseAnalisis from "@/components/DesgloseAnalisis";
import FotoZona from "@/components/FotoZona";

// Todas las zonas ordenadas de la más a la menos conveniente para el usuario
export default function RankingAnalisis() {
  const t = useTranslations("Analisis");
  const locale = useLocale();
  const { zonas, loading, error } = useZonas();
  const { user, cargandoSesion, preferencias, estado, resultados, anteriores, calculos, calcular, cancelar } = useAnalisis();

  if (loading || cargandoSesion) return <p role="status" className="mt-6">{t("cargandoZonas")}</p>;
  if (error) return <p role="alert" className="mt-6 text-red-700">{t("errorZonas")}</p>;
  if (!user) return <AvisoAnalisis motivo="login" />;
  if (!preferencias) return <AvisoAnalisis motivo="preferencias" />;
  if (zonas.length === 0) return <p role="alert" className="mt-6">{t("sinZonas")}</p>;

  const mejorZona = resultados.length ? zonas.find((z) => z.id === resultados[0].zonaId) : undefined;

  return (
    <>
      <p className="mt-4 text-sm">
        {t("usandoPreferencias")}{" "}
        <Link href={`/${locale}/preferencias`} className="text-forest underline">{t("cambiarPreferencias")}</Link>
      </p>
      <ControlesAnalisis
        estado={estado}
        textoBoton={t("calcularRanking")}
        onCalcular={() => calcular(zonas, t("historialRanking", { count: zonas.length }))}
        onCancelar={cancelar}
      />

      {estado === "listo" && resultados.length > 0 && (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* La zona más conveniente, con su desglose */}
          <section aria-labelledby="mejor-titulo" className="overflow-hidden rounded-3xl border border-tan bg-paper-warm lg:col-span-7">
            {mejorZona && (
              <FotoZona zona={mejorZona} className="h-40">
                <span className="text-xs text-tan">{t("mejorZona")}</span>
                <h2 id="mejor-titulo" className="font-serif text-3xl">{resultados[0].nombre}</h2>
              </FotoZona>
            )}
            <div className="p-6 sm:p-8">
              <p className="eyebrow">{t("indice")}</p>
              <DesgloseAnalisis resultado={resultados[0]} />
            </div>
          </section>

          {/* Ranking de todas las zonas */}
          <section aria-labelledby="ranking-titulo" className="rounded-3xl border border-tan bg-paper-warm p-5 lg:col-span-5">
            <h2 id="ranking-titulo" className="text-xl font-medium">{t("rankingTitulo")}</h2>
            <ol className="mt-4 max-h-[40rem] space-y-2 overflow-y-auto pr-1">
              {resultados.map((r, i) => (
                <li
                  key={r.zonaId}
                  className={`rounded-2xl border p-4 ${i === 0 ? "border-forest bg-paper-subtle" : "border-tan bg-white"}`}
                  data-cy="item-ranking"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="flex items-center font-medium">
                      <span
                        className={`mr-3 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${i === 0 ? "bg-forest text-white" : "border border-tan bg-paper-subtle text-espresso-soft"}`}
                      >
                        <span className="sr-only">{t("posicion", { n: i + 1 })}</span>
                        <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                      </span>
                      {r.nombre}
                    </p>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${i === 0 ? "bg-forest text-white" : "bg-paper-subtle text-brown"}`}>
                      {t("puntaje", { valor: r.total })}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pl-10 text-xs text-espresso-muted">
                    <span>{t(`nivel.${r.nivel}`)}</span>
                    <Link href={`/${locale}/zonas/${r.zonaId}#analisis`} className="text-forest underline">
                      {t("verDetalle", { nombre: r.nombre })}
                    </Link>
                  </div>
                  <div className="pl-10">
                    <CambioAnalisis antes={anteriores[r.zonaId]} ahora={r.total} />
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
      <AnalisisPrevios userId={user.id} version={calculos} />
    </>
  );
}
