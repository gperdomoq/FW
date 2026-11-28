"use client";
import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import { deleteOpinion, deleteZonaOpinion, saveOpinion, saveZonaOpinion, type Opinion, type ZonaOpinion } from "@/lib/storage";
import { resumenCalificaciones } from "@/lib/vivienda";
import { useFormulario } from "@/hooks/useFormulario";
import Campo from "./Campo";

type Review = Opinion | ZonaOpinion;
// user solo necesita id y nombre: la sesión ya no trae contraseña (viene del back)
function FormOpinion({ id, zona, own, user }: { id: string; zona: boolean; own?: Review; user: { id: string; name: string } }) {
  const t = useTranslations("Housing");
  const [error, setError] = useState("");
  const { formData, errors, handleChange, handleBlur, validarTodo } = useFormulario({ puntaje: String(own?.puntaje ?? 5), comentario: own?.comentario ?? "" }, (_name, value) => value.trim() ? "" : t("fieldRequired"));
  return <form noValidate data-cy="opinion-form" className="mt-5 tarjeta p-5" onSubmit={e => {
    e.preventDefault(); if (!validarTodo()) return;
    try {
      const data = { userId: user.id, nombre: user.name, puntaje: Number(formData.puntaje), comentario: formData.comentario.trim() };
      if (zona) saveZonaOpinion({ ...data, zonaId: id }); else saveOpinion({ ...data, apartamentoId: id });
      setError("");
    } catch { setError(t("saveError")); }
  }}>
    <h3 className="font-semibold">{own ? t("editMyOpinion") : t("leaveOpinion")}</h3>
    <Campo name="puntaje" label={t("rating")} value={formData.puntaje} opciones={["1", "2", "3", "4", "5"]} onChange={handleChange} />
    <Campo name="comentario" label={zona ? t("opinionAboutZone") : t("commentPrompt")} value={formData.comentario} textarea error={errors.comentario} onChange={handleChange} onBlur={handleBlur} />
    <button data-cy="save-opinion" className="mt-3 btn-primario">{t("saveOpinion")}</button>
    {own && <button data-cy="delete-opinion" type="button" className="ml-4 text-red-700 underline" onClick={() => { try { if (zona) deleteZonaOpinion(id, user.id); else deleteOpinion(id, user.id); } catch { setError(t("saveError")); } }}>{t("deleteMyOpinion")}</button>}
    {error && <p role="alert">{error}</p>}
  </form>;
}
export default function Opiniones({ id, zona = false, opiniones, loading, error }: { id: string; zona?: boolean; opiniones: Review[]; loading: boolean; error: boolean }) {
  const t = useTranslations("Housing");
  const locale = useLocale();
  const { user, loading: authLoading } = useAuth();
  const rating = resumenCalificaciones(opiniones);
  const own = opiniones.find(o => o.userId === user?.id);
  return <section id={zona ? "opiniones-zona" : "opiniones-apartamento"} data-cy={zona ? "zone-reviews" : "apartment-reviews"} className="mt-8 scroll-mt-24 tarjeta p-6">
    <h2 className="text-2xl font-semibold">{t(zona ? "zoneReviewsHeading" : "ratingsOpinions")}</h2>
    {zona && <p className="mt-2">{t("zoneReviewsIntro")}</p>}
    <p role="status" className="mt-2">{loading ? t("loading") : error ? t("loadError") : rating.average !== null ? t("reviewCount", { rating: rating.average.toFixed(1), count: rating.count }) : t("noOpinionsYet")}</p>
    {!loading && !authLoading && (user ? <FormOpinion key={`${id}-${user.id}-${own?.id ?? "new"}`} id={id} zona={zona} own={own} user={user} /> : <p className="mt-4"><Link href={`/${locale}/login`} className="underline">{t("login")}</Link> {t("loginToReview")}</p>)}
    <ul className="mt-5 space-y-3">{opiniones.map(o => <li data-cy="opinion-card" key={o.id} className="border-t border-tan pt-3"><strong>{o.id.startsWith("demo-op-") ? t("sampleOpinionName") : o.nombre} · {o.puntaje} / 5</strong><p>{o.id.startsWith("demo-op-") ? t(`sampleOpinion${o.id.slice(8)}`) : o.comentario}</p></li>)}</ul>
  </section>;
}