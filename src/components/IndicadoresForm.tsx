"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Campo from "@/components/Campo";
import { useFormulario } from "@/hooks/useFormulario";

export type IndicadoresData = {
  transporte: string;
  contaminacion: string;
  seguridad: string;
  servicios: string;
  ocio: string;
  distanciaUniversidad: string;
};

// todos los indicadores: entero entre 0 y 100
function validateField(_name: string, value: string): string {
  if (value.trim() === "") return "required";
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= 100 ? "" : "rango";
}

type Props = {
  nombreZona: string;
  valoresIniciales: IndicadoresData;
  onGuardar: (data: IndicadoresData) => Promise<void>;
};

export default function IndicadoresForm({ nombreZona, valoresIniciales, onGuardar }: Props) {
  const t = useTranslations("Datos");
  const { formData, errors, handleChange, handleBlur, validarTodo } =
    useFormulario(valoresIniciales, validateField);
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);

  const mensaje = (campo: string) => (errors[campo] ? t(`errors.${errors[campo]}`) : "");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError("");
    if (!validarTodo()) return;
    setLoading(true);
    try {
      await onGuardar(formData);
    } catch {
      setSubmitError(t("errors.submit"));
    } finally {
      setLoading(false);
    }
  }

  const campos = Object.keys(valoresIniciales) as (keyof IndicadoresData)[];

  return (
    <div className="flex justify-center px-4 py-10">
      <form onSubmit={handleSubmit} noValidate className="w-full max-w-lg rounded-2xl bg-white p-8 shadow">
        <h1 className="text-3xl font-bold">{t("editarTitulo", { nombre: nombreZona })}</h1>
        <p className="mt-2 text-sm">{t("editarAyuda")}</p>

        {campos.map((campo) => (
          <Campo
            key={campo}
            name={campo}
            label={t(`indicadores.${campo}`)}
            type="number"
            value={formData[campo]}
            error={mensaje(campo)}
            onChange={handleChange}
            onBlur={handleBlur}
          />
        ))}

        {submitError && <p role="alert" className="mt-4 text-red-700">{submitError}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-8 w-full rounded-lg bg-forest py-3 font-semibold text-cream disabled:opacity-50"
          data-cy="submit-indicadores"
        >
          {loading ? t("guardando") : t("guardar")}
        </button>
      </form>
    </div>
  );
}
