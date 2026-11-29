"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFormulario } from "@/hooks/useFormulario";
import { CONDICIONES_ALERTA, INDICADORES_ALERTA, UMBRAL_MAX, UMBRAL_MIN } from "@/lib/alertas";
import type { CondicionAlerta, IndicadorAlerta } from "@/services/alertas";
import type { Zona } from "@/services/zonas";

// nombre y umbral se validan con useFormulario; indicador y condicion son selects con un valor por defecto 
// siempre válido (igual que "estrato" en ZonaForm)
type CamposTexto = { zonaId: string; umbral: string };

export type AlertaFormData = CamposTexto & {
  indicador: IndicadorAlerta;
  condicion: CondicionAlerta;
};

function validateField(name: string, value: string): string {
  switch (name) {
    case "zonaId":
      return value === "" ? "zonaRequerida" : "";
    case "umbral":
      if (value.trim() === "" || !Number.isFinite(Number(value))) return "umbralInvalido";
      // el back pide un entero entre 0 y 100, igual que los indicadores de la zona
      return Number.isInteger(Number(value)) && Number(value) >= UMBRAL_MIN && Number(value) <= UMBRAL_MAX
        ? ""
        : "umbralRango";
    default:
      return "";
  }
}

type Props = {
  zonas: Zona[];
  valoresIniciales: AlertaFormData;
  textoBoton: string;
  textoEnviando: string;
  onGuardar: (data: AlertaFormData) => Promise<void>;
};

export default function AlertaForm({ zonas, valoresIniciales, textoBoton, textoEnviando, onGuardar }: Props) {
  const t = useTranslations("Alertas");
  const { formData, errors, handleChange, handleBlur, validarTodo } = useFormulario<CamposTexto>(
    { zonaId: valoresIniciales.zonaId, umbral: valoresIniciales.umbral },
    validateField,
  );
  const [indicador, setIndicador] = useState<IndicadorAlerta>(valoresIniciales.indicador);
  const [condicion, setCondicion] = useState<CondicionAlerta>(valoresIniciales.condicion);
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);

  const mensaje = (campo: string) => (errors[campo] ? t(`form.errors.${errors[campo]}`) : "");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError("");
    if (!validarTodo()) return;

    setLoading(true);
    try {
      await onGuardar({ ...formData, indicador, condicion });
    } catch {
      setSubmitError(t("form.errors.submit"));
    } finally {
      setLoading(false);
    }
  }

  const errorZona = mensaje("zonaId");
  const errorUmbral = mensaje("umbral");

  return (
    <div className="flex justify-center px-4 py-10">
      <form onSubmit={handleSubmit} noValidate className="w-full max-w-lg rounded-2xl bg-white p-8 shadow">
        {/* Zona a vigilar */}
        <div className="mt-4">
          <label htmlFor="zonaId" className="block font-semibold">{t("form.zona")}</label>
          <select
            id="zonaId"
            name="zonaId"
            value={formData.zonaId}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={!!errorZona}
            aria-describedby={errorZona ? "zonaId-error" : undefined}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
            data-cy="input-alerta-zona"
          >
            <option value="">{t("form.elegirZona")}</option>
            {zonas.map((z) => (
              <option key={z.id} value={z.id}>{z.nombre}</option>
            ))}
          </select>
          {errorZona && (
            <p id="zonaId-error" role="alert" className="mt-1 text-sm text-red-700" data-cy="error-alerta-zona">
              {errorZona}
            </p>
          )}
        </div>

        {/* Indicador de la zona a vigilar */}
        <div className="mt-4">
          <label htmlFor="indicador" className="block font-semibold">{t("form.indicador")}</label>
          <select
            id="indicador"
            value={indicador}
            onChange={(e) => setIndicador(e.target.value as IndicadorAlerta)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
            data-cy="input-alerta-indicador"
          >
            {INDICADORES_ALERTA.map((ind) => (
              <option key={ind} value={ind}>{t(`indicadores.${ind}`)}</option>
            ))}
          </select>
        </div>

        {/* Condición: mayor o menor que el umbral */}
        <div className="mt-4">
          <label htmlFor="condicion" className="block font-semibold">{t("form.condicion")}</label>
          <select
            id="condicion"
            value={condicion}
            onChange={(e) => setCondicion(e.target.value as CondicionAlerta)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
            data-cy="input-alerta-condicion"
          >
            {CONDICIONES_ALERTA.map((c) => (
              <option key={c} value={c}>{t(`condicion.${c}`)}</option>
            ))}
          </select>
        </div>

        {/* Valor límite */}
        <div className="mt-4">
          <label htmlFor="umbral" className="block font-semibold">{t("form.umbral")}</label>
          <input
            id="umbral"
            name="umbral"
            type="number"
            min={UMBRAL_MIN}
            max={UMBRAL_MAX}
            value={formData.umbral}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={!!errorUmbral}
            aria-describedby={errorUmbral ? "umbral-error" : undefined}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
            data-cy="input-alerta-umbral"
          />
          {errorUmbral && (
            <p id="umbral-error" role="alert" className="mt-1 text-sm text-red-700" data-cy="error-alerta-umbral">
              {errorUmbral}
            </p>
          )}
        </div>

        {submitError && (
          <p role="alert" className="mt-4 text-red-700" data-cy="error-submit-alerta">
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-8 w-full rounded-lg bg-forest py-3 font-semibold text-cream disabled:opacity-50"
          data-cy="submit-alerta"
        >
          {loading ? textoEnviando : textoBoton}
        </button>
      </form>
    </div>
  );
}
