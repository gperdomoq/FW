"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, Sparkles, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { AvatarMenu } from "./AvatarMenu";
import { NotificacionesBell } from "./NotificacionesBell";
import { useRevisarAlertas } from "@/hooks/useRevisarAlertas";

function iniciales(nombre: string): string {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export default function Header() {
  const locale = useLocale();
  const t = useTranslations("Nav");
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useRevisarAlertas();

  const items = user
    ? [
        { label: t("apartments"), href: `/${locale}/apartamentos` },
        { label: t("compareZones"), href: `/${locale}/comparar` },
        { label: t("mapa"), href: `/${locale}/mapa` },
        { label: t("analisis"), href: `/${locale}/analisis` },
        { label: t("datos"), href: `/${locale}/datos` },
        { label: t("asistente"), href: `/${locale}/asistente` },
        { label: t("savedApartments"), href: `/${locale}/guardados` },
        { label: t("perfil"), href: `/${locale}/perfil` },
        { label: t("preferencias"), href: `/${locale}/preferencias` },
        { label: t("historial"), href: `/${locale}/historial` },
        { label: t("alertas"), href: `/${locale}/alertas` },
        { label: t("notificaciones"), href: `/${locale}/notificaciones` },
        { label: t("foro"), href: `/${locale}/foro` },
      ]
    : [
        { label: t("apartments"), href: `/${locale}/apartamentos` },
        { label: t("compareZones"), href: `/${locale}/comparar` },
        { label: t("mapa"), href: `/${locale}/mapa` },
        { label: t("datos"), href: `/${locale}/datos` },
        { label: t("foro"), href: `/${locale}/foro` },
        { label: t("login"), href: `/${locale}/login` },
        { label: t("registro"), href: `/${locale}/registro` },
      ];

  // links principales (pill de navegación del diseño)
  const principales = [
    { label: t("home"), href: `/${locale}`, exacto: true },
    { label: t("zonas"), href: `/${locale}/zonas` },
    { label: t("mapa"), href: `/${locale}/mapa` },
    { label: t("analisis"), href: `/${locale}/analisis` },
    { label: t("apartments"), href: `/${locale}/apartamentos` },
    { label: t("datos"), href: `/${locale}/datos` },
  ];
  const activo = (href: string, exacto?: boolean) =>
    exacto ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-tan bg-cream/95 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href={`/${locale}`} className="flex shrink-0 items-center gap-2 text-2xl font-bold uppercase tracking-[-0.03em] text-forest">
            Convive
            <span className="mb-1 h-1.5 w-1.5 rounded-full bg-forest" aria-hidden="true" />
          </Link>

          {/* Navegación principal en forma de píldora — escritorio */}
          <nav aria-label={t("principal")} className="hidden items-center gap-1 rounded-full border border-tan bg-paper-subtle p-1 lg:flex">
            {principales.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={activo(item.href, item.exacto) ? "page" : undefined}
                className={
                  activo(item.href, item.exacto)
                    ? "rounded-full bg-forest px-4 py-2 text-center text-xs font-medium text-white"
                    : "rounded-full px-4 py-2 text-center text-xs font-medium text-espresso-soft transition-colors hover:bg-white/70 hover:text-brown"
                }
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Derecha — escritorio */}
          <div className="hidden items-center gap-3 lg:flex">
            {user && (
              <Link
                href={`/${locale}/asistente`}
                className="inline-flex items-center gap-1.5 rounded-full border border-tan bg-paper-warm px-3.5 py-1.5 text-xs font-medium text-espresso-soft hover:border-forest hover:text-forest"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {t("asistente")}
              </Link>
            )}

            {user && <NotificacionesBell />}

            <LocaleSwitcher />
            {user ? (
              <AvatarMenu />
            ) : (
              <div className="flex items-center gap-2">
                <Link href={`/${locale}/login`} className="rounded px-2 text-sm font-medium text-brown hover:text-forest">
                  {t("login")}
                </Link>
                <Link
                  href={`/${locale}/registro`}
                  className="rounded-full bg-forest px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-forest-deep"
                >
                  {t("registro")}
                </Link>
              </div>
            )}
          </div>

          {/* Derecha — móvil */}
          <div className="flex items-center gap-2 lg:hidden">
            <Link
              href={`/${locale}/zonas`}
              aria-label={t("zonas")}
              className="rounded-full bg-forest p-2 text-white"
            >
              <Search className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-controls="menu-movil"
              aria-label={mobileOpen ? t("cerrarMenu") : t("abrirMenu")}
              className="rounded p-2 text-brown"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Espaciador para compensar el header fijo */}
      <div className="h-20" />

      {/* Panel de menú móvil */}
      {mobileOpen && (
        <div id="menu-movil" className="fixed inset-0 z-40 overflow-y-auto bg-cream pt-20 lg:hidden">
          <div className="flex flex-col gap-1 px-6 py-6">
            {user && (
              <div className="mb-2 flex items-center gap-3 border-b border-tan pb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-forest text-sm font-semibold text-cream">
                  {iniciales(user.name)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-brown">{user.name}</p>
                  <p className="text-xs text-brown/50">{user.email}</p>
                </div>
              </div>
            )}
            {items.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="border-b border-tan/50 py-3 text-base font-medium text-brown hover:text-forest"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex items-center gap-3 py-2">
              <LocaleSwitcher />
            </div>
            {user && (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                  router.push(`/${locale}/login`);
                }}
                className="mt-2 py-3 text-left text-base font-medium text-red-600"
              >
                {t("logout")}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
