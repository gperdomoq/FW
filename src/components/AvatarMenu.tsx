"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";

function iniciales(nombre: string): string {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function AvatarMenu() {
  const t = useTranslations("Nav");
  const locale = useLocale();
  const router = useRouter();
  const { user, logout } = useAuth();

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (!user) return null;

  function handleLogout() {
    logout();
    setOpen(false);
    router.push(`/${locale}/login`);
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        data-cy="btn-avatar"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={t("hola", { name: user.name })}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-forest text-xs font-semibold text-cream transition-colors hover:bg-forest/90"
      >
        {iniciales(user.name)}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-tan bg-cream shadow-md"
        >
          <div className="border-b border-tan px-4 py-3" data-cy="user-name">
            <p className="text-sm font-semibold text-brown">{user.name}</p>
            <p className="mt-0.5 text-xs text-brown/50">{user.email}</p>
          </div>

          <Link href={`/${locale}/guardados`} role="menuitem" onClick={() => setOpen(false)} className="block px-4 py-2.5 text-sm text-brown hover:bg-[#EDE8DB]">{t("savedApartments")}</Link>
          <Link
            href={`/${locale}/perfil`}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-4 py-2.5 text-sm text-brown transition-colors hover:bg-[#EDE8DB]"
          >
            {t("perfil")}
          </Link>
          <Link
            href={`/${locale}/preferencias`}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-4 py-2.5 text-sm text-brown transition-colors hover:bg-[#EDE8DB]"
          >
            {t("preferencias")}
          </Link>
          <Link
            href={`/${locale}/historial`}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-4 py-2.5 text-sm text-brown transition-colors hover:bg-[#EDE8DB]"
          >
            {t("historial")}
          </Link>
          <Link
            href={`/${locale}/alertas`}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-4 py-2.5 text-sm text-brown transition-colors hover:bg-[#EDE8DB]"
            data-cy="link-alertas"
          >
            {t("alertas")}
          </Link>
          <Link
            href={`/${locale}/foro`}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-4 py-2.5 text-sm text-brown transition-colors hover:bg-[#EDE8DB]"
            data-cy="link-foro"
          >
            {t("foro")}
          </Link>

          <div className="border-t border-tan">
            <button
              type="button"
              role="menuitem"
              data-cy="btn-logout"
              onClick={handleLogout}
              className="block w-full px-4 py-2.5 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
            >
              {t("logout")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
