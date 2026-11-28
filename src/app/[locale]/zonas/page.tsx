import Link from "next/link";
import { getTranslations } from "next-intl/server";
import ListaZonas from "@/components/ListaZonas";
import BuscarZonas from "@/components/BuscarZonas";
import { criteriosDesdeQuery } from "@/lib/busquedaZonas";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function ZonasPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const t = await getTranslations("Housing");
  const z = await getTranslations("Zonas");
  const query = await searchParams;
  const criterios = criteriosDesdeQuery(query);
  return <main className="mx-auto w-full max-w-7xl px-4 py-10 text-brown sm:px-6">
    {/* Encabezado editorial */}
    <p className="inline-flex items-center gap-2 rounded-full border border-tan bg-paper-subtle px-3 py-1 text-xs text-espresso-soft">
      <span className="h-1.5 w-1.5 rounded-full bg-forest" aria-hidden="true" />
      {z("eyebrow")}
    </p>
    <h1 className="mt-4 text-5xl font-normal sm:text-6xl">
      {z("heroTitulo")} <span className="font-serif italic text-forest">{z("heroAcento")}</span>
    </h1>
    <p className="mt-4 max-w-2xl text-lg font-light leading-relaxed text-espresso-soft">{t("exploreIntro")}</p>
    <div className="mt-6 flex flex-wrap gap-3"><Link href={`/${locale}/zonas/nueva`} className="btn-primario" data-cy="link-nueva-zona">{t("newZone")}</Link><Link href={`/${locale}/mapa`} className="btn-secundario" data-cy="link-mapa">{z("linkMapa")}</Link><Link href={`/${locale}/analisis`} className="btn-secundario" data-cy="link-analisis">{z("linkAnalisis")}</Link><Link href={`/${locale}/comparar`} className="btn-secundario">{t("compareZones")}</Link><Link href={`/${locale}/datos`} className="btn-secundario" data-cy="link-datos">{z("linkDatos")}</Link></div>
    {query.creada && typeof query.creada === "string" && <p role="status" className="mt-4 rounded-xl border border-forest/20 bg-forest-tint p-3 text-forest">{t("zoneCreated", {name: query.creada})}</p>}
    {typeof query.editada === "string" && <p role="status" className="mt-4 rounded-xl border border-forest/20 bg-forest-tint p-3 text-forest" data-cy="msg-zona-editada">{z("editada", {nombre: query.editada})}</p>}
    {typeof query.eliminada === "string" && <p role="status" className="mt-4 rounded-xl border border-forest/20 bg-forest-tint p-3 text-forest" data-cy="msg-zona-eliminada">{z("eliminada", {nombre: query.eliminada})}</p>}
    <BuscarZonas criterios={criterios} />
    <ListaZonas locale={locale} criterios={criterios} />
  </main>;
}
