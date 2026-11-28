"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";

export function HomeCTAButtons() {
  const t = useTranslations("Home");
  const locale = useLocale();
  const { user } = useAuth();

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Link
        href={`/${locale}/${user ? "preferencias" : "registro"}`}
        className="btn-primario w-full sm:w-auto"
      >
        <Search className="h-4 w-4" />
        {t("ctaSearch")}
      </Link>
      {!user && (
        <Link
          href={`/${locale}/login`}
          className="btn-secundario w-full sm:w-auto"
        >
          {t("ctaLogin")}
        </Link>
      )}
    </div>
  );
}
