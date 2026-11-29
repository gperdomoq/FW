"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useZonasVivienda as useZonas } from "@/hooks/useApartamentos";
import { normalizar } from "@/lib/vivienda";
import TablaZonas from "@/components/TablaZonas";
import GuardarComparacion from "@/components/GuardarComparacion";

import { useAuth } from "@/lib/auth-context";
import { registrarEntrada } from "@/services/historial";

export default function CompararZonasPage() {
  const locale = useLocale(), t = useTranslations("Housing");
  const { zonas, loading, error } = useZonas();
  const [ids, setIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const selected = zonas.filter(z => ids.includes(z.id));

  const { user } = useAuth();
  const ultimaRegistrada = useRef("");
  const hayComparacion = selected.length >= 2;
  const clave = selected.map((z) => z.id).join();
  const nombres = selected.map((z) => z.nombre).join(" vs ");

  // queda en el historial cada vez que se compara un grupo distinto de zonas
  useEffect(() => {
    if (!user || !hayComparacion || ultimaRegistrada.current === clave) return;
    ultimaRegistrada.current = clave;
    void registrarEntrada({ type: "comparacion", label: nombres, href: `/${locale}/comparar` });
  }, [user, hayComparacion, clave, nombres, locale]);

  const visibles = zonas.filter(z => normalizar(`${z.nombre} ${z.localidad}`).includes(normalizar(search)));
  return <div className="mx-auto w-full max-w-6xl px-6 py-10 text-brown">
    <h1 className="text-5xl font-normal">{t("compareZones")}</h1><p className="mt-3">{t("compareZonesIntro")}</p>
    <label className="mt-5 block">{t("searchZones")}<input data-cy="compare-zone-search" className="mt-2 block w-full rounded border p-3" value={search} onChange={e => setSearch(e.target.value)} /></label>
    <p role="status" className="mt-3">{loading ? t("loading") : error ? t("loadError") : t("selectedZones", { count: selected.length })}</p>
    <div className="mt-3 grid max-h-72 gap-3 overflow-y-auto sm:grid-cols-2">{visibles.map(z => <label key={z.id} className="rounded-xl border border-tan bg-paper-warm p-3"><input data-cy="compare-zone" type="checkbox" checked={ids.includes(z.id)} disabled={selected.length >= 3 && !ids.includes(z.id)} onChange={() => setIds(old => old.includes(z.id) ? old.filter(id => id !== z.id) : [...selected.map(z => z.id), z.id])} /> {z.nombre} · {z.localidad}</label>)}</div>
    {!loading && !visibles.length && <p>{t("noZonesSearch")}</p>}
    <div className="mt-3 flex flex-wrap gap-2">{selected.map(z => <button data-cy="remove-selected-zone" key={z.id} className="btn-secundario" onClick={() => setIds(old => old.filter(id => id !== z.id))}>{t("removeSelection", { name: z.nombre })}</button>)}</div>
    {selected.length < 2 ? <p className="mt-6">{t("chooseTwo")}</p> : <><TablaZonas zonas={selected} /><GuardarComparacion key={selected.map(z => z.id).join()} contenido={{ tipo: "zonas", zonas: selected }} /></>}
    <Link href={`/${locale}/apartamentos`} className="mt-6 inline-block underline">{t("seeCompareApartments")}</Link>
  </div>;
}
