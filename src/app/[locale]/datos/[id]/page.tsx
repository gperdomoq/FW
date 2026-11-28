"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import IndicadoresForm, { type IndicadoresData } from "@/components/IndicadoresForm";
import { getZona, updateZona, type Zona } from "@/services/zonas";
import { registrarActualizacion } from "@/services/datos";

export default function EditarIndicadoresPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Datos");
  const { id } = useParams<{ id: string }>();
  const [zona, setZona] = useState<Zona | null | undefined>(undefined);

  useEffect(() => {
    getZona(id).then((data) => setZona(data));
  }, [id]);

  if (zona === undefined) return <p role="status" className="px-8 py-10">{t("cargando")}</p>;
  if (zona === null) {
    return (
      <p className="px-8 py-10">
        {t("noExiste")}{" "}
        <Link href={`/${locale}/datos`} className="underline">{t("volver")}</Link>
      </p>
    );
  }

  // se guarda en una constante para usarlo dentro de guardar()
  const nombre = zona.nombre;

  async function guardar(data: IndicadoresData) {
    await updateZona(id, {
      transporte: Number(data.transporte),
      contaminacion: Number(data.contaminacion),
      seguridad: Number(data.seguridad),
      servicios: Number(data.servicios),
      ocio: Number(data.ocio),
      distanciaUniversidad: Number(data.distanciaUniversidad),
      actualizadoEn: new Date().toISOString(),
    });
    await registrarActualizacion({ tipo: "manual", estado: "completado", detalle: nombre });
    const params = new URLSearchParams({ actualizada: nombre });
    router.push(`/${locale}/datos?${params.toString()}`);
  }

  // si un indicador no existe todavía, el campo arranca vacío
  const valor = (n?: number) => (n === undefined ? "" : String(n));

  return (
    <>
      <Link href={`/${locale}/datos`} className="mx-8 mt-6 inline-block text-forest underline">← {t("volver")}</Link>
      <IndicadoresForm
        nombreZona={zona.nombre}
        valoresIniciales={{
          transporte: valor(zona.transporte),
          contaminacion: valor(zona.contaminacion),
          seguridad: valor(zona.seguridad),
          servicios: valor(zona.servicios),
          ocio: valor(zona.ocio),
          distanciaUniversidad: valor(zona.distanciaUniversidad),
        }}
        onGuardar={guardar}
      />
    </>
  );
}
