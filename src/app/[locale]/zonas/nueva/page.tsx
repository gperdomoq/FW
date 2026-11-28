"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import ZonaForm, { zonaFormVacio, type Ubicacion, type ZonaFormData } from "@/components/ZonaForm";
import { createZona } from "@/services/zonas";

export default function NuevaZonaPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("NuevaZona");

  async function crear(data: ZonaFormData, ubicacion: Ubicacion) {
    const zona = await createZona({
      nombre: data.nombre.trim(),
      localidad: data.localidad.trim(),
      precioPromedio: Number(data.precioPromedio),
      estrato: Number(data.estrato),
      descripcion: data.descripcion.trim(),
      puntaje: 0,
      lat: ubicacion.lat,
      lng: ubicacion.lng,
    });
    const params = new URLSearchParams({ creada: zona.nombre });
    router.push(`/${locale}/zonas?${params.toString()}`);
  }

  return (
    <ZonaForm
      titulo={t("heading")}
      textoBoton={t("submit")}
      textoEnviando={t("enviando")}
      valoresIniciales={zonaFormVacio}
      onGuardar={crear}
    />
  );
}
