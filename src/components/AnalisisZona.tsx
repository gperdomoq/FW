"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useAnalisis } from "@/hooks/useAnalisis";
import AvisoAnalisis from "@/components/AvisoAnalisis";
import ControlesAnalisis from "@/components/ControlesAnalisis";
import DesgloseAnalisis from "@/components/DesgloseAnalisis";
import CambioAnalisis from "@/components/CambioAnalisis";
import type { Zona } from "@/services/zonas";

// Bloque "¿Qué tan conveniente es esta zona para ti?" en el detalle de la zona
export default function AnalisisZona({ zona }: { zona: Zona }) {
  const t = useTranslations("Analisis");
  const locale = useLocale();
  const { user, cargandoSesion, preferencias, estado, resultados, anteriores, calcular, cancelar } = useAnalisis();

  const resultado = resultados.find((r) => r.zonaId === zona.id);

  return (
    <section id="analisis" aria-labelledby="analisis-titulo" className="tarjeta mt-8 scroll-mt-24">
      <p className="eyebrow mb-2">R11</p>
      <h2 id="analisis-titulo" className="text-2xl font-normal sm:text-3xl">{t("zonaTitulo", { nombre: zona.nombre })}</h2>

      {cargandoSesion ? null : !user ? (
        <AvisoAnalisis motivo="login" />
      ) : !preferencias ? (
        <AvisoAnalisis motivo="preferencias" />
      ) : (
        <>
          <p className="mt-2 text-sm">
            {t("usandoPreferencias")}{" "}
            <Link href={`/${locale}/preferencias`} className="text-forest underline">{t("cambiarPreferencias")}</Link>
          </p>
          <ControlesAnalisis
            estado={estado}
            textoBoton={t("calcularZona")}
            onCalcular={() => calcular([zona], t("historialZona", { nombre: zona.nombre }))}
            onCancelar={cancelar}
          />
          {estado === "listo" && resultado && (
            <>
              <DesgloseAnalisis resultado={resultado} />
              <CambioAnalisis antes={anteriores[zona.id]} ahora={resultado.total} />
              <Link href={`/${locale}/analisis#previos-titulo`} className="mt-2 inline-block text-sm text-forest underline">
                {t("verPrevios")}
              </Link>
            </>
          )}
        </>
      )}
    </section>
  );
}
