"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";

export function HomeBottomCTA() {
  const t = useTranslations("Home");
  const locale = useLocale();
  const { user, loading } = useAuth();

  if (loading || user) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl bg-forest p-10 text-white sm:p-16">
        <h2 className="relative z-10 max-w-xl text-3xl font-normal sm:text-4xl">
          {t("ctaBottomTitle")}
        </h2>
        <p className="relative z-10 mb-8 mt-4 max-w-md leading-relaxed text-forest-tint">
          {t("ctaBottomSubtitle")}
        </p>
        <Link
          href={`/${locale}/registro`}
          className="relative z-10 inline-flex rounded-full bg-paper-warm px-8 py-3.5 text-sm font-semibold text-forest transition-colors hover:bg-white"
        >
          {t("ctaBottomButton")}
        </Link>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-6 right-0 select-none text-[9rem] font-bold uppercase leading-none tracking-tighter text-white/5 sm:text-[12rem]"
        >
          Convive
        </span>
      </div>
    </section>
  );
}
