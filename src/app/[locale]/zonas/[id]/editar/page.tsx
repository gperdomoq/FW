"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import ZonaForm, { type Ubicacion, type ZonaFormData } from "@/components/ZonaForm";
import { getZona, updateZona, type Zona } from "@/services/zonas";

export default function EditarZonaPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("EditarZona");
  const { id } = useParams<{ id: string }>();

  // undefined = cargando, null = no existe (mismo patrón del detalle)
  const [zona, setZona] = useState<Zona | null | undefined>(undefined);

  useEffect(() => {
    getZona(id).then((data) => setZona(data));
  }, [id]);

  if (zona === undefined) {
    return <p role="status" className="px-8 py-10">{t("cargando")}</p>;
  }
  if (zona === null) {
    return (
      <p className="px-8 py-10">
        {t("noExiste")}{" "}
        <Link href={`/${locale}/zonas`} className="underline">{t("volver")}</Link>
      </p>
    );
  }

  async function guardar(data: ZonaFormData, ubicacion: Ubicacion) {
    const actualizada = await updateZona(id, {
      nombre: data.nombre.trim(),
      localidad: data.localidad.trim(),
      precioPromedio: Number(data.precioPromedio),
      estrato: Number(data.estrato),
      descripcion: data.descripcion.trim(),
      lat: ubicacion.lat,
      lng: ubicacion.lng,
    });
    const params = new URLSearchParams({ editada: actualizada.nombre });
    router.push(`/${locale}/zonas?${params.toString()}`);
  }

  return (
    <ZonaForm
      titulo={t("heading", { nombre: zona.nombre })}
      textoBoton={t("submit")}
      textoEnviando={t("enviando")}
      valoresIniciales={{
        nombre: zona.nombre,
        localidad: zona.localidad,
        precioPromedio: String(zona.precioPromedio),
        estrato: String(zona.estrato),
        descripcion: zona.descripcion,
      }}
      ubicacionInicial={zona.lat !== undefined && zona.lng !== undefined ? { lat: zona.lat, lng: zona.lng } : undefined}
      onGuardar={guardar}
    />
  );
}
