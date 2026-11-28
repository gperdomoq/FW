"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFormulario } from "@/hooks/useFormulario";
import type { Zona } from "@/services/zonas";

type Campos = { titulo: string; contenido: string };

function validateField(name: string, value: string): string {
  switch (name) {
    case "titulo":
      if (value.trim() === "") return "tituloRequerido";
      return value.trim().length < 5 ? "tituloCorto" : "";
    case "contenido":
      if (value.trim() === "") return "contenidoRequerido";
      return value.trim().length < 15 ? "contenidoCorto" : "";
    default:
      return "";
  }
}

export type NuevoTemaData = Campos & { zonaId: string };

type Props = {
  zonas: Zona[];
  zonaInicial: string;
  onPublicar: (data: NuevoTemaData) => Promise<void>;
};

// Publicar un tema nuevo en el foro: puede ser general o quedar asociado a
// una zona (por ejemplo, para seguir hablando de una zona que se encontró
// con la búsqueda, ver R06).
export default function NuevoTemaForm({ zonas, zonaInicial, onPublicar }: Props) {
  const t = useTranslations("Foro");
  const { formData, errors, handleChange, handleBlur, validarTodo } = useFormulario<Campos>(
    { titulo: "", contenido: "" },
    validateField,
  );
  const [zonaId, setZonaId] = useState(zonaInicial);
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);

  const mensaje = (campo: string) => (errors[campo] ? t(`form.errors.${errors[campo]}`) : "");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError("");
    if (!validarTodo()) return;

    setLoading(true);
    try {
      await onPublicar({ ...formData, zonaId });
    } catch {
      setSubmitError(t("form.errors.submit"));
    } finally {
      setLoading(false);
    }
  }

  const errorTitulo = mensaje("titulo");
  const errorContenido = mensaje("contenido");

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 rounded-2xl bg-white p-6 shadow">
      <div>
        <label htmlFor="titulo" className="block font-semibold">{t("form.campoTitulo")}</label>
        <input
          id="titulo"
          name="titulo"
          value={formData.titulo}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={!!errorTitulo}
          aria-describedby={errorTitulo ? "titulo-error" : undefined}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          data-cy="input-tema-titulo"
        />
        {errorTitulo && (
          <p id="titulo-error" role="alert" className="mt-1 text-sm text-red-700" data-cy="error-tema-titulo">
            {errorTitulo}
          </p>
        )}
      </div>

      <div className="mt-4">
        <label htmlFor="zonaId" className="block font-semibold">{t("form.campoZona")}</label>
        <select
          id="zonaId"
          value={zonaId}
          onChange={(e) => setZonaId(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          data-cy="input-tema-zona"
        >
          <option value="">{t("form.sinZona")}</option>
          {zonas.map((z) => (
            <option key={z.id} value={z.id}>{z.nombre}</option>
          ))}
        </select>
      </div>

      <div className="mt-4">
        <label htmlFor="contenido" className="block font-semibold">{t("form.campoContenido")}</label>
        <textarea
          id="contenido"
          name="contenido"
          rows={5}
          value={formData.contenido}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={!!errorContenido}
          aria-describedby={errorContenido ? "contenido-error" : undefined}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          data-cy="input-tema-contenido"
        />
        {errorContenido && (
          <p id="contenido-error" role="alert" className="mt-1 text-sm text-red-700" data-cy="error-tema-contenido">
            {errorContenido}
          </p>
        )}
      </div>

      {submitError && (
        <p role="alert" className="mt-4 text-red-700" data-cy="error-submit-tema">
          {submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-6 rounded-lg bg-forest px-5 py-2.5 font-semibold text-cream disabled:opacity-50"
        data-cy="submit-tema"
      >
        {loading ? t("form.publicando") : t("form.publicar")}
      </button>
    </form>
  );
}
