"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
export default function FotoApartamento({ src, nombre }: { src?: string; nombre: string }) {
  const t = useTranslations("Housing");
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <div data-cy="apartment-photo-fallback" className="mb-4 flex h-44 items-center justify-center rounded-2xl bg-forest-tint text-forest">{t("noPhoto")}</div>;
  // User-provided image URLs are optional; failures leave a readable fallback.
  // eslint-disable-next-line @next/next/no-img-element
  return <img data-cy="apartment-photo" src={src} alt={t("photoAlt", { name: nombre })} onError={() => setFailed(true)} loading="lazy" className="mb-4 h-44 w-full rounded-2xl object-cover" />;
}
