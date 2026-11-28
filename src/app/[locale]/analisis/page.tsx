import { getTranslations } from "next-intl/server";
import RankingAnalisis from "@/components/RankingAnalisis";

export default async function AnalisisPage() {
  const t = await getTranslations("Analisis");

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 text-brown sm:px-6">
      <p className="inline-flex items-center gap-2 rounded-full bg-forest px-3 py-1 text-xs font-medium text-white">
        {t("eyebrow")}
      </p>
      <h1 className="mt-4 text-5xl font-normal sm:text-6xl">
        {t("heroTitulo")} <span className="font-serif italic text-forest">{t("heroAcento")}</span>
      </h1>
      <p className="mt-4 max-w-2xl text-lg font-light leading-relaxed text-espresso-soft">{t("intro")}</p>
      <RankingAnalisis />
    </main>
  );
}
