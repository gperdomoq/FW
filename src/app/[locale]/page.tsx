import Link from "next/link";
import { ArrowRight, Gauge, MapPinned, MessageSquare, SlidersHorizontal, Star } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getZonas } from "@/services/zonas";
import { fuentes } from "@/data/fuentes";
import { HomeCTAButtons } from "@/components/HomeCTAButtons";
import FotoZona from "@/components/FotoZona";
import { HomeBottomCTA } from "@/components/HomeBottomCTA";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function Home({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations("Home");
  const todas = await getZonas();
  const zonas = todas.slice(0, 4);

  const priceFormatter = new Intl.NumberFormat(locale === "en" ? "en-US" : "es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  });

  const features = [
    { Icon: Gauge, title: t("featureAnalysisTitle"), desc: t("featureAnalysisDesc") },
    { Icon: SlidersHorizontal, title: t("featureProfileTitle"), desc: t("featureProfileDesc") },
    { Icon: MessageSquare, title: t("featureAssistantTitle"), desc: t("featureAssistantDesc") },
  ];

  const pasos = [
    { n: "01", title: t("paso1Titulo"), desc: t("paso1Desc") },
    { n: "02", title: t("paso2Titulo"), desc: t("paso2Desc") },
    { n: "03", title: t("paso3Titulo"), desc: t("paso3Desc") },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:pt-14">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-tan pb-6 text-xs">
          <p>
            <span className="text-espresso-muted">01 · Convive Bogotá</span>
            <span className="mx-2 text-sand">/</span>
            <span className="font-semibold text-forest">{t("eyebrow")}</span>
          </p>
          <p className="hidden items-center gap-2 font-medium text-forest sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-moss" aria-hidden="true" />
            {t("fuentesActivas", { count: fuentes.length })}
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-12 pt-10 lg:grid-cols-12 lg:gap-16">
          <div className="space-y-8 lg:col-span-7">
            <h1 className="text-5xl font-normal text-brown sm:text-6xl xl:text-7xl">
              {t("heroTitle")}{" "}
              <span className="font-serif italic text-forest">{t("heroTitleBreak")}</span>
            </h1>
            <p className="max-w-2xl text-lg font-light leading-relaxed text-espresso-soft">
              {t("heroSubtitle")}
            </p>

            {/* Cómo funciona */}
            <div className="space-y-4 rounded-2xl border border-tan bg-paper-subtle p-6">
              <p className="text-xs font-semibold text-brown">{t("pasosTitulo")}</p>
              <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {pasos.map((p, i) => (
                  <li
                    key={p.n}
                    className={
                      i === 2
                        ? "rounded-xl bg-forest p-4 text-white"
                        : "rounded-xl border border-tan bg-white p-4"
                    }
                  >
                    <span className={`mb-1 block text-xs font-semibold ${i === 2 ? "text-tan" : "text-forest"}`}>
                      {p.n} · {p.title}
                    </span>
                    <span className={`text-xs leading-snug ${i === 2 ? "text-forest-tint" : "text-espresso-soft"}`}>
                      {p.desc}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <HomeCTAButtons />
          </div>

          <div className="space-y-6 lg:col-span-5">
          {/* Foto de portada (ilustrativa, generada con Stitch) */}
          <figure className="rounded-3xl border border-tan bg-paper-warm p-3">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-forest">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/zonas/inicio.jpg" alt={t("fotoPortadaAlt")} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-brown/70 via-transparent to-transparent" aria-hidden="true" />
              <figcaption className="absolute bottom-4 left-4 right-4 font-serif text-base italic leading-snug text-paper-subtle">
                “{t("cita")}”
              </figcaption>
            </div>
          </figure>

          {/* Tarjeta de cifras */}
          <div className="relative overflow-hidden rounded-3xl border border-forest-soft bg-forest p-8 text-white">
            <div className="flex items-center justify-between border-b border-white/10 pb-6 text-xs text-tan">
              <span>{t("statTitulo")}</span>
              <MapPinned className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="grid grid-cols-2 gap-6 pt-6">
              <div>
                <p className="text-7xl font-light leading-none tracking-tight">{todas.length}</p>
                <p className="mt-2 text-xs text-tan">{t("statZonas")}</p>
              </div>
              <div className="border-l border-white/10 pl-6">
                <p className="text-7xl font-light leading-none tracking-tight">{fuentes.length}</p>
                <p className="mt-2 text-xs text-tan">{t("statFuentes")}</p>
              </div>
            </div>
            <Link
              href={`/${locale}/analisis`}
              className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white"
            >
              {t("statLink")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          </div>
        </div>
      </section>

      {/* Funcionalidades */}
      <section className="mx-auto max-w-7xl border-t border-tan px-4 py-16 sm:px-6">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="eyebrow mb-2">02</p>
            <h2 className="text-3xl font-normal text-brown sm:text-4xl">{t("featuresTitle")}</h2>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {features.map(({ Icon, title, desc }, i) => (
            <article key={title} className="tarjeta transition-colors hover:border-forest">
              <div className="mb-8 flex items-center justify-between">
                <span className="text-xs font-semibold text-forest">{t("pilar", { n: `0${i + 1}` })}</span>
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-tan bg-paper-subtle text-forest">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <h3 className="mb-3 text-2xl font-normal text-brown">{title}</h3>
              <p className="text-sm leading-relaxed text-espresso-soft">{desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Zonas destacadas */}
      <section className="mx-auto max-w-7xl border-t border-tan px-4 py-16 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">03</p>
            <h2 className="text-3xl font-normal text-brown sm:text-4xl">{t("zonesTitle")}</h2>
          </div>
          <Link href={`/${locale}/zonas`} className="shrink-0 text-sm font-semibold text-forest underline underline-offset-4">
            {t("zonesViewAll")}
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {zonas.map((zona) => (
            <Link
              key={zona.id}
              href={`/${locale}/zonas/${zona.id}`}
              className="group overflow-hidden rounded-3xl border border-tan bg-paper-warm transition-colors hover:border-forest"
            >
              <FotoZona zona={zona} className="h-44">
                <span className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-paper-warm px-2.5 py-1 text-xs font-semibold text-brown">
                  <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                  {zona.puntaje}
                </span>
                <span className="text-xs text-tan">{zona.localidad}</span>
                <span className="font-serif text-2xl">{zona.nombre}</span>
              </FotoZona>
              <div className="p-5">
                <p className="text-xs text-espresso-muted">{t("zonesPricePrefix")}</p>
                <p className="mt-1 text-lg font-semibold text-brown">{priceFormatter.format(zona.precioPromedio)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <HomeBottomCTA />
    </div>
  );
}
