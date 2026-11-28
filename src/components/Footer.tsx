import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ShieldCheck } from "lucide-react";
import { fuentes } from "@/data/fuentes";

// Pie de página común a todas las páginas (diseño de Stitch)
export default async function Footer() {
  const t = await getTranslations("Footer");
  const locale = await getLocale();

  const explorar = [
    { label: t("zonas"), href: `/${locale}/zonas` },
    { label: t("mapa"), href: `/${locale}/mapa` },
    { label: t("analisis"), href: `/${locale}/analisis` },
    { label: t("datos"), href: `/${locale}/datos` },
  ];

  return (
    <footer className="mt-16 border-t border-tan bg-paper-subtle">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <p className="text-xl font-bold uppercase tracking-[-0.03em] text-forest">Convive</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-espresso-soft">{t("descripcion")}</p>
          <p className="mt-4 flex items-center gap-2 text-xs text-espresso-muted">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {t("neutralidad")}
          </p>
        </div>

        <nav aria-labelledby="footer-fuentes">
          <h2 id="footer-fuentes" className="text-sm font-semibold text-brown">{t("fuentesTitulo")}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {fuentes.map((f) => (
              <li key={f.id}>
                <a
                  href={f.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t("fuenteExterna", { nombre: f.nombre })}
                  className="text-espresso-soft underline decoration-tan underline-offset-4 hover:text-forest hover:decoration-forest"
                >
                  {f.nombre}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="footer-explorar">
          <h2 id="footer-explorar" className="text-sm font-semibold text-brown">{t("explorarTitulo")}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {explorar.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-espresso-soft hover:text-forest">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 border-t border-tan px-4 py-6 text-xs text-espresso-muted sm:flex-row sm:px-6">
        <p>{t("derechos")}</p>
        <p className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-moss" aria-hidden="true" />
          {t("actualizado")}
        </p>
      </div>
    </footer>
  );
}
