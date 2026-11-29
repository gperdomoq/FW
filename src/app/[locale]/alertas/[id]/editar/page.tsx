"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import AlertaForm, { type AlertaFormData } from "@/components/AlertaForm";
import { useAuth } from "@/lib/auth-context";
import { actualizarAlerta, getAlerta, type Alerta } from "@/services/alertas";
import { getZonas, type Zona } from "@/services/zonas";

export default function EditarAlertaPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Alertas");
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useAuth();

  const [zonas, setZonas] = useState<Zona[]>([]);
  // undefined = cargando, null = no existe (mismo patrón de zonas/[id]/editar)
  const [alerta, setAlerta] = useState<Alerta | null | undefined>(undefined);

  useEffect(() => {
    if (!user) return;
    Promise.all([getZonas(), getAlerta(id)])
      .then(([zonasData, alertaData]) => {
        setZonas(zonasData);
        setAlerta(alertaData);
      })
      .catch(() => setAlerta(null));
  }, [user, id]);

  if (loading || (user && alerta === undefined)) {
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

  if (!alerta) {
    return (
      <p className="px-8 py-10">
        {t("noExiste")}{" "}
        <Link href={`/${locale}/alertas`} className="underline">{t("form.volver")}</Link>
      </p>
    );
  }

  async function guardar(data: AlertaFormData) {
    await actualizarAlerta(id, {
      zonaId: data.zonaId,
      indicador: data.indicador,
      condicion: data.condicion,
      umbral: Number(data.umbral),
    });
    router.push(`/${locale}/alertas?editada=1`);
  }

  return (
    <>
      <h1 className="mt-8 text-center text-3xl font-bold text-brown">{t("form.tituloEditar")}</h1>
      <AlertaForm
        zonas={zonas}
        valoresIniciales={{
          zonaId: alerta.zonaId,
          indicador: alerta.indicador,
          condicion: alerta.condicion,
          umbral: String(alerta.umbral),
        }}
        textoBoton={t("form.guardar")}
        textoEnviando={t("form.guardando")}
        onGuardar={guardar}
      />
      <p className="pb-10 text-center">
        <Link href={`/${locale}/alertas`} className="underline">
          {t("form.volver")}
        </Link>
      </p>
    </>
  );
}
