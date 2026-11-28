"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarClock } from "lucide-react";
import { formatoFecha } from "@/lib/fechas";
import { proximaEjecucion } from "@/lib/programacion";
import {
  getProgramacion,
  guardarProgramacion,
  PROGRAMACION_INICIAL,
  type Frecuencia,
  type ProgramacionSync as Programacion,
} from "@/services/datos";

// Formulario para programar la actualización automática (HU21)
export default function ProgramacionSync() {
  const t = useTranslations("Datos");
  const locale = useLocale();
  const [programacion, setProgramacion] = useState<Programacion>(PROGRAMACION_INICIAL);
  // próxima ejecución según la programación guardada (null = desactivada)
  const [proxima, setProxima] = useState<Date | null>(null);
  const [mensaje, setMensaje] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    getProgramacion().then((p) => {
      setProgramacion(p);
      setProxima(proximaEjecucion(p, new Date()));
      // marca para las pruebas E2E: ya se cargó la programación guardada
      formRef.current?.setAttribute("data-listo", "true");
    });
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await guardarProgramacion(programacion);
    setProxima(proximaEjecucion(programacion, new Date()));
    setMensaje(programacion.activa ? t("programacionGuardada") : t("programacionDesactivada"));
  }


  return (
    <form ref={formRef} onSubmit={handleSubmit} className="mt-4 rounded-lg border border-tan p-4" data-cy="form-programacion">
      <h3 className="flex items-center gap-2 font-semibold">
        <CalendarClock className="h-5 w-5 text-forest" aria-hidden="true" />
        {t("programacionTitulo")}
      </h3>
      <p className="mt-1 text-sm">{t("programacionAyuda")}</p>

      <label className="mt-3 flex items-center gap-2">
        <input
          type="checkbox"
          checked={programacion.activa}
          onChange={(e) => setProgramacion({ ...programacion, activa: e.target.checked })}
          className="h-4 w-4 accent-forest"
          data-cy="programacion-activa"
        />
        {t("programacionActivar")}
      </label>

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="frecuencia" className="block text-sm font-semibold">{t("frecuencia")}</label>
          <select
            id="frecuencia"
            value={programacion.frecuencia}
            onChange={(e) => setProgramacion({ ...programacion, frecuencia: e.target.value as Frecuencia })}
            disabled={!programacion.activa}
            className="mt-1 w-full rounded-lg border border-tan bg-cream px-3 py-2 disabled:opacity-50"
            data-cy="programacion-frecuencia"
          >
            <option value="diaria">{t("frecuencias.diaria")}</option>
            <option value="semanal">{t("frecuencias.semanal")}</option>
            <option value="mensual">{t("frecuencias.mensual")}</option>
          </select>
        </div>
        <div>
          <label htmlFor="hora" className="block text-sm font-semibold">{t("hora")}</label>
          <input
            id="hora"
            type="time"
            value={programacion.hora}
            onChange={(e) => setProgramacion({ ...programacion, hora: e.target.value })}
            disabled={!programacion.activa}
            className="mt-1 w-full rounded-lg border border-tan bg-cream px-3 py-2 disabled:opacity-50"
            data-cy="programacion-hora"
          />
        </div>
      </div>

      <button
        type="submit"
        className="mt-4 rounded-lg border border-forest px-4 py-2 text-sm font-semibold text-forest focus:outline-none focus:ring-2 focus:ring-forest"
        data-cy="btn-guardar-programacion"
      >
        {t("programacionGuardar")}
      </button>

      <p role="status" className="mt-3 text-sm" data-cy="proxima-ejecucion">
        {mensaje && <span className="block font-medium text-forest">{mensaje}</span>}
        {proxima ? t("proximaEjecucion", { fecha: formatoFecha(proxima, locale, "full") }) : t("sinProgramacion")}
      </p>
    </form>
  );
}
