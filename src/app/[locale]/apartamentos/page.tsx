"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import type { Apartamento } from "@/lib/storage";
import { deleteApartamento, saveApartamento } from "@/services/vivienda";
import { useApartamentos } from "@/hooks/useApartamentos";
import { useOpiniones } from "@/hooks/useOpiniones";
import { useZonasVivienda as useZonas } from "@/hooks/useApartamentos";
import { coordenadasApartamento, coordenadasZona } from "@/lib/ubicaciones";
import { descripcionApartamento, nombreApartamento, precioCOP, resumenCalificaciones } from "@/lib/vivienda";
import FotoApartamento from "@/components/FotoApartamento";
import OrdenApartamentos from "@/components/OrdenApartamentos";
import GuardarComparacion from "@/components/GuardarComparacion";
import { ordenarApartamentos, type OrdenApartamentos as Orden } from "@/lib/vivienda";
import { useFavoritos } from "@/hooks/useFavoritos";
import GuardarApartamento from "@/components/GuardarApartamento";
import MapaUbicaciones from "@/components/MapaUbicaciones";
import FiltrosApartamentos from "@/components/FiltrosApartamentos";
import FormApartamento from "@/components/FormApartamento";
import TablaComparacion from "@/components/TablaComparacion";
import { ConfirmarDialogo } from "@/components/ConfirmarDialogo";

export default function ApartamentosPage() {
  const favoritos = useFavoritos();
  const locale = useLocale();
  const t = useTranslations("Housing");
  const { user } = useAuth();
  const { apartamentos: catalogo } = useApartamentos();
  const { opiniones } = useOpiniones();
  const { zonas } = useZonas();
  const [filtro, setFiltro] = useState({ texto: "", precio: "", habitaciones: "", area: "" });
  const { apartamentos, loading, error } = useApartamentos(filtro);
  const [orden, setOrden] = useState<Orden>("precioAsc");
  const [referencia, setReferencia] = useState("");
  const [mine, setMine] = useState(false);
  const [editing, setEditing] = useState<Apartamento>();
  const [selected, setSelected] = useState<string[]>([]);
  const [deleting, setDeleting] = useState<Apartamento>();
  const [deleteError, setDeleteError] = useState("");
  const results = useMemo(() => {
    const reference = zonas.find(z => z.id === referencia);
    return ordenarApartamentos(apartamentos.filter(a => !mine || a.ownerId === String(user?.id)), orden, zonas, reference ? coordenadasZona(reference) : undefined);
  }, [apartamentos, orden, zonas, referencia, mine, user?.id]);
  const puntos = useMemo(() => results.map(a => { const [lat, lng] = coordenadasApartamento(a, zonas); return { id: a.id, nombre: nombreApartamento(a, t), tipo: "apartamento" as const, lat, lng, href: `/${locale}/apartamentos/${a.id}` }; }), [results, locale, t, zonas]);
  const comparison = catalogo.filter(a => selected.includes(a.id));
  function resetForm() { setEditing(undefined); }
  return <div className="mx-auto max-w-6xl px-6 py-10 text-brown">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-5xl font-normal">{t("apartments")}</h1><Link href={`/${locale}/guardados`} className="font-semibold text-forest underline">{t("savedApartments")}</Link></div>
    <p className="mt-2">{t("apartmentsIntro")}</p>
    <div className="mt-5 flex gap-3"><button data-cy="all-apartments" className="btn-secundario" aria-pressed={!mine} onClick={() => { setMine(false); setFiltro({ texto: "", precio: "", habitaciones: "", area: "" }); }}>{t("allApartments")}</button><button data-cy="my-apartments" className="btn-secundario" aria-pressed={mine} onClick={() => { setMine(true); setFiltro({ texto: "", precio: "", habitaciones: "", area: "" }); }}>{t("myApartments")}</button></div>
    {mine && !user && <p data-cy="my-apartments-login" className="mt-3"><Link href={`/${locale}/login`} className="underline">{t("loginToOwn")}</Link></p>}
    <Link className="btn-primario mt-4 inline-block" href={`/${locale}/apartamentos/nuevo`}>{t("publishApartment")}</Link>
    <details className="tarjeta mt-4 p-4" open><summary className="cursor-pointer font-semibold">{t("filtersTitle")}</summary><FiltrosApartamentos value={filtro} onChange={setFiltro} /><button className="btn-secundario mt-3" onClick={() => setFiltro({ texto: "", precio: "", habitaciones: "", area: "" })}>{t("clearFilters")}</button></details>
    <OrdenApartamentos orden={orden} onOrden={setOrden} referencia={referencia} onReferencia={setReferencia} zonas={zonas} />
    <p role="status" className="mt-3">{loading ? t("loading") : error ? t("loadError") : t("found", { count: results.length })}</p>
    <div className="mt-4"><MapaUbicaciones puntos={puntos} /><p className="mt-2 text-sm">{t("listMapTip")}</p></div>
    {!loading && !results.length && <p className="mt-4">{t("noneSearch")}</p>}
    <ul className="mt-5 grid gap-4 md:grid-cols-2">{results.map(a => {
      const rating = resumenCalificaciones(opiniones.filter(o => o.apartamentoId === a.id));
      return <li key={a.id} data-id={a.id} data-cy="apartment-card" className="tarjeta p-5">
        <FotoApartamento key={a.imagen ?? "empty"} src={a.imagen} nombre={nombreApartamento(a, t)} />
        <Link data-cy="apartment-detail" href={`/${locale}/apartamentos/${a.id}`} className="text-xl font-semibold text-forest hover:underline">{nombreApartamento(a, t)}</Link>
        <p>{a.localidad} · {precioCOP(a.precio, locale)} · {t("bedrooms", { count: a.habitaciones })} · {a.area} m²</p>
        <details className="my-3 rounded-lg bg-paper-warm p-3"><summary className="cursor-pointer">{t("moreDetails")}</summary><p>{a.direccion?.replace(/^Sector /, t("addressPrefix"))}</p><p className="mt-2">{descripcionApartamento(a, t)}</p></details>
        <p className="mt-2">{rating.average !== null ? t("reviewCount", { rating: rating.average.toFixed(1), count: rating.count }) : t("noRating")}</p>
        <GuardarApartamento id={a.id} saved={favoritos.includes(a.id)} />
        <label className="mt-3 block"><input data-cy="compare-apartment" type="checkbox" checked={selected.includes(a.id)} disabled={comparison.length >= 3 && !selected.includes(a.id)} onChange={() => setSelected(old => old.includes(a.id) ? old.filter(id => id !== a.id) : [...comparison.map(a => a.id), a.id])} /> {t("compare")}</label>
        {user && String(user.id) === a.ownerId && <div className="mt-3 flex gap-3"><button data-cy="edit-apartment" className="underline" onClick={() => { setEditing(a); requestAnimationFrame(() => document.getElementById("form-apartamento")?.scrollIntoView({ behavior: "smooth" })); }}>{t("edit")}</button><button data-cy="delete-apartment" className="text-red-700 underline" onClick={() => { setDeleting(a); setDeleteError(""); }}>{t("delete")}</button></div>}
      </li>;
    })}</ul>
    <p className="mt-5 text-sm">{t("comparisonLimit")}</p>
    <TablaComparacion apartamentos={comparison} opiniones={opiniones} />
    {comparison.length >= 2 && <GuardarComparacion key={comparison.map(a => a.id).join()} contenido={{ tipo: "apartamentos", apartamentos: comparison, opiniones: opiniones.filter(o => comparison.some(a => a.id === o.apartamentoId)) }} />}
    {editing && user && <section id="form-apartamento" className="mt-8 tarjeta p-5"><h2>{t("editApartment")}</h2>
      <FormApartamento key={editing.id} apartamento={editing} zonas={zonas} onCancel={resetForm} onSave={async data => { await saveApartamento(data, editing.id); resetForm(); }} />
    </section>}
    <ConfirmarDialogo open={!!deleting} titleId="delete-apartment-title" title={t("delete")} body={t("deleteConfirm")} confirmLabel={t("delete")} onCancel={() => setDeleting(undefined)} onConfirm={async () => {
      if (!deleting || !user) return;
      try { await deleteApartamento(deleting.id); setSelected(old => old.filter(id => id !== deleting.id)); if (editing?.id === deleting.id) resetForm(); setDeleting(undefined); } catch { setDeleteError(t("saveError")); }
    }}>{deleteError && <p role="alert">{deleteError}</p>}</ConfirmarDialogo>
  </div>;
}
