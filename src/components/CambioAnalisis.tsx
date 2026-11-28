"use client";

import { useTranslations } from "next-intl";

// "Antes 72 · ahora 75 (+3)": compara con el análisis anterior de la zona (HU28)
export default function CambioAnalisis({ antes, ahora }: { antes?: number; ahora: number }) {
  const t = useTranslations("Analisis");
  if (antes === undefined) return null;

  const diferencia = ahora - antes;
  const texto =
    diferencia === 0
      ? t("cambioIgual", { antes })
      : t(diferencia > 0 ? "cambioSube" : "cambioBaja", { antes, ahora, diferencia: Math.abs(diferencia) });

  return (
    <p className="text-sm text-brown/80" data-cy="cambio-analisis">
      <span aria-hidden="true">{diferencia > 0 ? "↑ " : diferencia < 0 ? "↓ " : "= "}</span>
      {texto}
    </p>
  );
}
