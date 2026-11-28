"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Zona } from "@/services/zonas";

type Props = {
  zona: Zona;
  className?: string;
  children?: React.ReactNode;
};

// Encabezado con la foto de la zona. Si la zona no tiene foto (o no carga),
// se muestra un fondo verde del diseño. Lo que va en children se pinta encima.
export default function FotoZona({ zona, className = "h-40", children }: Props) {
  const t = useTranslations("Zonas");
  const [fallo, setFallo] = useState(false);
  const conFoto = zona.imagen && !fallo;

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-forest-soft to-forest ${className}`}>
      {conFoto && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={zona.imagen}
          alt={t("fotoAlt", { nombre: zona.nombre })}
          onError={() => setFallo(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {/* degradado para que el texto blanco se lea sobre la foto */}
      <div className="absolute inset-0 bg-gradient-to-t from-brown/80 via-brown/10 to-transparent" aria-hidden="true" />
      <div className="relative flex h-full flex-col justify-end p-5 text-white">{children}</div>
    </div>
  );
}
