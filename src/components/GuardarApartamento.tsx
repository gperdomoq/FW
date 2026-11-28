"use client";

import { Heart } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useFavoritos } from "@/hooks/useFavoritos";
import { toggleFavorito } from "@/lib/storage";

export default function GuardarApartamento({ id }: { id: string }) {
  const t = useTranslations("Housing");
  const locale = useLocale();
  const router = useRouter();
  const { user } = useAuth();
  const saved = useFavoritos().includes(id);
  return <button type="button" aria-pressed={saved} data-cy="guardar-apartamento"
    onClick={() => user ? toggleFavorito(user.id, id) : router.push(`/${locale}/login`)}
    className="mt-3 inline-flex items-center gap-2 rounded-lg border border-forest px-3 py-2 text-sm font-medium text-forest">
    <Heart size={17} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
    {saved ? t("savedApartment") : t("saveApartment")}
  </button>;
}
