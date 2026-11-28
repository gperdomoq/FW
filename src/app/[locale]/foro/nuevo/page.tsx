"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import NuevoTemaForm, { type NuevoTemaData } from "@/components/NuevoTemaForm";
import { useAuth } from "@/lib/auth-context";
import { crearTemaForo } from "@/lib/storage";
import { getZonas, type Zona } from "@/services/zonas";

export default function NuevoTemaPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Foro");
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();

  const [zonas, setZonas] = useState<Zona[]>([]);

  useEffect(() => {
    getZonas().then(setZonas);
  }, []);

  if (loading) return null;

  if (!user) {
    return (
      <p className="px-8 py-10">
        {t("necesitaLoginPublicar")}{" "}
        <Link href={`/${locale}/login`} className="underline">
          {t("irLogin")}
        </Link>
      </p>
    );
  }

  const zonaInicial = searchParams.get("zonaId") ?? "";

  async function publicar(data: NuevoTemaData) {
    const zona = zonas.find((z) => z.id === data.zonaId);
    const tema = crearTemaForo({
      userId: user!.id,
      autor: user!.name,
      zonaId: zona?.id,
      zonaNombre: zona?.nombre,
      titulo: data.titulo.trim(),
      contenido: data.contenido.trim(),
    });
    router.push(`/${locale}/foro/${tema.id}`);
  }

  return (
    <div className="mx-auto max-w-2xl px-8 py-10">
      <Link href={`/${locale}/foro`} className="hover:underline">
        ← {t("volver")}
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-brown">{t("form.titulo")}</h1>
      <NuevoTemaForm zonas={zonas} zonaInicial={zonaInicial} onPublicar={publicar} />
    </div>
  );
}
