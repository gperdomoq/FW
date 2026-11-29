"use client";
import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import { guardarComparacion, type ContenidoComparacion } from "@/lib/comparaciones";
export default function GuardarComparacion({ contenido }: { contenido: ContenidoComparacion }) {
  const t = useTranslations("Housing"), locale = useLocale();
  const { user } = useAuth();
  const [status, setStatus] = useState("");
  if (!user) return <p className="mt-4"><Link href={`/${locale}/login`} className="underline">{t("loginToSaveComparison")}</Link></p>;
  return <div className="mt-4"><button data-cy="save-comparison" className="btn-primario" onClick={async () => { try { await guardarComparacion(contenido); setStatus("comparisonSaved"); } catch { setStatus("saveError"); } }}>{t("saveComparison")}</button> <Link href={`/${locale}/guardados#comparaciones`} className="underline">{t("savedComparisons")}</Link><p role="status" data-cy="comparison-save-status">{status && t(status)}</p></div>;
}
