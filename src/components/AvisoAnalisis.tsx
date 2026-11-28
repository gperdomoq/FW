"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

// Mensaje cuando no se puede calcular: falta sesión o faltan preferencias.
export default function AvisoAnalisis({ motivo }: { motivo: "login" | "preferencias" }) {
  const t = useTranslations("Analisis");
  const locale = useLocale();

  return (
    <p role="alert" className="mt-4 rounded-lg border border-tan bg-cream p-4" data-cy={`aviso-${motivo}`}>
      {motivo === "login" ? t("necesitaLogin") : t("sinPreferencias")}{" "}
      <Link
        href={`/${locale}/${motivo === "login" ? "login" : "preferencias"}`}
        className="font-semibold text-forest underline"
      >
        {motivo === "login" ? t("irLogin") : t("irPreferencias")}
      </Link>
    </p>
  );
}
