"use client";
import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import { useDatosVivienda } from "@/hooks/useDatosVivienda";
import { getComparaciones, eliminarComparacion } from "@/lib/comparaciones";
import TablaComparacion from "./TablaComparacion";
import TablaZonas from "./TablaZonas";
export default function ComparacionesGuardadas() {
  const t = useTranslations("Housing"), locale = useLocale();
  const { user } = useAuth();
  const { data, loading, error } = useDatosVivienda(getComparaciones);
  const [fallo, setFallo] = useState(false);
  const own = (data ?? []).filter(c => c.userId === String(user?.id));
  return <section id="comparaciones" className="mt-10 scroll-mt-24"><h2 className="text-3xl font-normal">{t("savedComparisons")}</h2><p className="mt-2">{t("snapshotHint")}</p>
    <p role="status">{loading ? t("loading") : error ? t("loadError") : !own.length ? t("noSavedComparisons") : ""}</p>
    {fallo && <p role="alert">{t("saveError")}</p>}
    {own.map(c => <article data-cy="saved-comparison" className="mt-5 border-t border-tan pt-5" key={c.id}><h3 className="text-xl">{t(c.contenido.tipo === "zonas" ? "compareZones" : "comparison")} · {new Date(c.fecha).toLocaleString(locale)}</h3>{c.contenido.tipo === "zonas" ? <TablaZonas zonas={c.contenido.zonas} /> : <TablaComparacion apartamentos={c.contenido.apartamentos} opiniones={c.contenido.opiniones} />}<button data-cy="delete-saved-comparison" className="btn-secundario mt-3" onClick={async () => { try { await eliminarComparacion(c.id); setFallo(false); } catch { setFallo(true); } }}>{t("delete")}</button></article>)}
  </section>;
}
