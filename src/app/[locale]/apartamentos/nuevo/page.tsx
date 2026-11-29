"use client";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import FormApartamento from "@/components/FormApartamento";
import { useZonasVivienda } from "@/hooks/useApartamentos";
import { saveApartamento } from "@/services/vivienda";

export default function PublicarApartamento() {
  const locale = useLocale(), t = useTranslations("Housing");
  const { user, loading } = useAuth();
  const { zonas } = useZonasVivienda();
  const router = useRouter();
  return <section className="mx-auto max-w-3xl px-6 py-10">
    <Link className="underline" href={`/${locale}/apartamentos`}>{t("backApartments")}</Link>
    <h1 className="mt-4 text-4xl">{t("publishApartment")}</h1>
    {loading ? <p>{t("loading")}</p> : user ? <FormApartamento zonas={zonas} onCancel={() => router.back()}
      onSave={async data => {
        const apartamento = await saveApartamento(data);
        router.push(`/${locale}/apartamentos/${apartamento.id}`);
      }} /> : <Link href={`/${locale}/login`}>{t("loginToPublish")}</Link>}
  </section>;
}
