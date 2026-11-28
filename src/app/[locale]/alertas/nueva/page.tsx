"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import AlertaForm, { type AlertaFormData } from "@/components/AlertaForm";
import { useAuth } from "@/lib/auth-context";
import { crearAlerta } from "@/lib/storage";
import { getZonas, type Zona } from "@/services/zonas";

export default function NuevaAlertaPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Alertas");
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();

  const [zonas, setZonas] = useState<Zona[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    getZonas()
      .then(setZonas)
      .finally(() => setCargando(false));
  }, []);

  if (loading || cargando) {
    return <p role="status" className="px-8 py-10">{t("cargando")}</p>;
  }

  if (!user) {
    return (
      <p className="px-8 py-10">
        {t("needLogin")}{" "}
        <Link href={`/${locale}/login`} className="underline">
          {t("goLogin")}
        </Link>
      </p>
    );
  }

  const zonaId = searchParams.get("zonaId") ?? "";

  async function crear(data: AlertaFormData) {
    const zona = zonas.find((z) => z.id === data.zonaId);
    await crearAlerta({
      userId: user!.id,
      zonaId: data.zonaId,
      indicador: data.indicador,
      condicion: data.condicion,
      umbral: Number(data.umbral),
    });
    const params = new URLSearchParams({ creada: zona?.nombre ?? "" });
    router.push(`/${locale}/alertas?${params.toString()}`);
  }

  return (
    <>
      <h1 className="mt-8 text-center text-3xl font-bold text-brown">{t("form.tituloNueva")}</h1>
      <AlertaForm
        zonas={zonas}
        valoresIniciales={{ zonaId, indicador: "precioPromedio", condicion: "menorQue", umbral: "" }}
        textoBoton={t("form.guardar")}
        textoEnviando={t("form.guardando")}
        onGuardar={crear}
      />
      <p className="pb-10 text-center">
        <Link href={`/${locale}/alertas`} className="underline">
          {t("form.volver")}
        </Link>
      </p>
    </>
  );
}
