import { getTranslations } from "next-intl/server";
import PanelDatos from "@/components/PanelDatos";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function DatosPage({ searchParams }: Props) {
  const t = await getTranslations("Datos");
  const query = await searchParams;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 text-brown sm:px-6">
      <p className="inline-flex items-center gap-2 rounded-full border border-tan bg-paper-subtle px-3 py-1 text-xs text-espresso-soft">
        <span className="h-1.5 w-1.5 rounded-full bg-moss" aria-hidden="true" />
        {t("eyebrow")}
      </p>
      <h1 className="mt-4 text-5xl font-normal sm:text-6xl">{t("titulo")}</h1>
      <p className="mt-4 max-w-2xl text-lg font-light leading-relaxed text-espresso-soft">{t("intro")}</p>
      {typeof query.actualizada === "string" && (
        <p role="status" className="mt-4 rounded-xl border border-forest/20 bg-forest-tint p-3 text-forest" data-cy="msg-indicadores-guardados">
          {t("actualizada", { nombre: query.actualizada })}
        </p>
      )}
      <PanelDatos />
    </main>
  );
}
