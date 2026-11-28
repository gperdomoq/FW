"use client";

import { useTranslations } from "next-intl";
import { Calculator, Loader2 } from "lucide-react";
import type { EstadoAnalisis } from "@/hooks/useAnalisis";

type Props = {
  estado: EstadoAnalisis;
  textoBoton: string;
  onCalcular: () => void;
  onCancelar: () => void;
};

// Botón "Calcular", botón "Cancelar" y el estado anunciado al lector de pantalla
export default function ControlesAnalisis({ estado, textoBoton, onCalcular, onCancelar }: Props) {
  const t = useTranslations("Analisis");

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onCalcular}
          disabled={estado === "calculando"}
          className="btn-primario"
          data-cy="btn-calcular-analisis"
        >
          <Calculator className="h-4 w-4" aria-hidden="true" />
          {textoBoton}
        </button>
        {estado === "calculando" && (
          <button
            type="button"
            onClick={onCancelar}
            className="btn-secundario"
            data-cy="btn-cancelar-analisis"
          >
            {t("cancelar")}
          </button>
        )}
      </div>
      <p aria-live="polite" className="mt-3 flex items-center gap-2 text-sm">
        {estado === "calculando" && (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span data-cy="analisis-calculando">{t("calculando")}</span>
          </>
        )}
      </p>
    </div>
  );
}
