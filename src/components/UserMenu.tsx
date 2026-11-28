"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";

type Props = { onNavigate?: () => void };

export default function UserMenu({ onNavigate }: Props) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Nav");
  const { user, logout } = useAuth();

  function handleLogout() {
    logout();
    onNavigate?.();
    router.push(`/${locale}/login`);
  }

  if (user) {
    return (
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-4">
        <Link href={`/${locale}/perfil`} onClick={onNavigate} className="hover:underline">
          {t("perfil")}
        </Link>
        <Link href={`/${locale}/preferencias`} onClick={onNavigate} className="hover:underline">
          {t("preferencias")}
        </Link>
        <Link href={`/${locale}/historial`} onClick={onNavigate} className="hover:underline">
          {t("historial")}
        </Link>
        <Link href={`/${locale}/asistente`} onClick={onNavigate} className="hover:underline">
          {t("asistente")}
        </Link>
        <span data-cy="user-name">{t("hola", { name: user.name })}</span>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-lg border border-brown px-3 py-1 hover:bg-tan/30"
        >
          {t("logout")}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-4">
      <Link href={`/${locale}/login`} onClick={onNavigate} className="hover:underline">
        {t("login")}
      </Link>
      <Link
        href={`/${locale}/registro`}
        onClick={onNavigate}
        className="rounded-lg bg-forest px-4 py-2 font-semibold text-cream"
      >
        {t("registro")}
      </Link>
    </div>
  );
}
