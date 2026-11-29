"use client";

import { Heart } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { viviendaApi } from "@/services/vivienda";
import { useState } from "react";

export default function GuardarApartamento({ id, saved }: { id: string; saved: boolean }) {
  const t = useTranslations("Housing");
  const locale = useLocale();
  const router = useRouter();
  const { user } = useAuth();
  const [error, setError] = useState(false);
  return <><button type="button" aria-pressed={saved} data-cy="guardar-apartamento"
    onClick={async () => {
      if (!user) return router.push(`/${locale}/login`);
      try { await viviendaApi("/apartamentos/" + id + "/favorito", saved ? "DELETE" : "PUT"); setError(false); } catch { setError(true); }
    }}
    className="mt-3 inline-flex items-center gap-2 rounded-lg border border-forest px-3 py-2 text-sm font-medium text-forest">
    <Heart size={17} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
    {saved ? t("savedApartment") : t("saveApartment")}
  </button>{error && <span role="alert">{t("saveError")}</span>}</>;
}
