"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Pencil, Trash2 } from "lucide-react";
import { ConfirmarDialogo } from "@/components/ConfirmarDialogo";
import { deleteZona, type Zona } from "@/services/zonas";

// Botones de editar y eliminar que aparecen en el detalle de una zona.
export default function AccionesZona({ zona }: { zona: Zona }) {
  const t = useTranslations("ZonaDetalle");
  const locale = useLocale();
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState("");

  async function eliminar() {
    try {
      await deleteZona(zona.id);
      const params = new URLSearchParams({ eliminada: zona.nombre });
      router.push(`/${locale}/zonas?${params.toString()}`);
    } catch {
      setConfirmOpen(false);
      setError(t("errorEliminar"));
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <Link
        href={`/${locale}/zonas/${zona.id}/editar`}
        aria-label={t("editarAria", { nombre: zona.nombre })}
        className="inline-flex items-center gap-2 rounded-lg border border-forest px-4 py-2 text-sm font-medium text-forest focus:outline-none focus:ring-2 focus:ring-forest"
        data-cy="link-editar-zona"
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
        {t("editar")}
      </Link>
      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        aria-label={t("eliminarAria", { nombre: zona.nombre })}
        className="inline-flex items-center gap-2 rounded-lg border border-red-700 px-4 py-2 text-sm font-medium text-red-700 focus:outline-none focus:ring-2 focus:ring-red-700"
        data-cy="btn-eliminar-zona"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
        {t("eliminar")}
      </button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      <ConfirmarDialogo
        open={confirmOpen}
        titleId="eliminar-zona-titulo"
        title={t("confirmarTitulo", { nombre: zona.nombre })}
        body={t("confirmarTexto")}
        confirmLabel={t("eliminar")}
        onConfirm={eliminar}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
