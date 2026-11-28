"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, CheckCircle, Loader2, RefreshCw, XCircle } from "lucide-react";
import { ConfirmarDialogo } from "@/components/ConfirmarDialogo";
import ProgramacionSync from "@/components/ProgramacionSync";
import { fuentes } from "@/data/fuentes";
import { formatoFecha } from "@/lib/fechas";
import { useSincronizacion } from "@/hooks/useSincronizacion";
import { getZonas, type Zona } from "@/services/zonas";
import { getActualizaciones, type Actualizacion } from "@/services/datos";

const INDICADORES = ["transporte", "contaminacion", "seguridad", "servicios", "ocio", "distanciaUniversidad"] as const;

export default function PanelDatos() {
  const t = useTranslations("Datos");
  const locale = useLocale();
  const [zonas, setZonas] = useState<Zona[]>([]);
  const [registro, setRegistro] = useState<Actualizacion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // cada vez que cambia, se vuelven a cargar zonas y registro
  const [recargas, setRecargas] = useState(0);

  const sync = useSincronizacion(() => setRecargas((n) => n + 1));

  useEffect(() => {
    Promise.all([getZonas(), getActualizaciones()])
      .then(([z, r]) => {
        setZonas(z);
        setRegistro(r);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [recargas]);


  if (loading) return <p role="status" className="mt-6">{t("cargando")}</p>;
  if (error) return <p role="alert" className="mt-6 text-red-700">{t("errorCarga")}</p>;

  // ícono + texto del estado (no solo color)
  const iconos = {
    inactivo: null,
    enCurso: <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />,
    completado: <CheckCircle className="h-5 w-5 text-green-700" aria-hidden="true" />,
    cancelado: <XCircle className="h-5 w-5 text-brown" aria-hidden="true" />,
    error: <AlertTriangle className="h-5 w-5 text-red-700" aria-hidden="true" />,
  };

  return (
    <>
      {/* saltos directos a cada sección */}
      <nav aria-label={t("atajos")} className="mt-4 flex flex-wrap gap-4 text-sm">
        <a href="#sincronizacion" className="text-forest underline">{t("irSync")}</a>
        <a href="#indicadores" className="text-forest underline">{t("irIndicadores")}</a>
        <a href="#registro" className="text-forest underline">{t("irRegistro")}</a>
      </nav>

      {/* 1. Fuentes */}
      <section aria-labelledby="fuentes-titulo" className="mt-8">
        <h2 id="fuentes-titulo" className="text-2xl font-semibold">{t("fuentesTitulo")}</h2>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {fuentes.map((f) => (
            <li key={f.id} className="rounded-xl bg-white p-4 shadow">
              <p className="font-semibold">{f.nombre}</p>
              <p className="text-sm text-brown/70">{f.entidad}</p>
              <p className="mt-1 text-sm">{t("fuenteIndicador", { indicador: t(`indicadores.${f.indicador}`) })}</p>
              <a
                href={f.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t("fuenteLink", { nombre: f.nombre })}
                className="mt-2 inline-block text-sm text-forest underline"
              >
                {t("verFuente")}
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* 2. Sincronización */}
      <section id="sincronizacion" aria-labelledby="sync-titulo" className="mt-10 scroll-mt-24 rounded-xl bg-white p-6 shadow">
        <h2 id="sync-titulo" className="text-2xl font-semibold">{t("syncTitulo")}</h2>
        <p className="mt-2 text-sm">{t("syncAyuda")}</p>

        <ProgramacionSync />

        <h3 className="mt-6 font-semibold">{t("syncAhoraTitulo")}</h3>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={sync.estado === "enCurso"}
            className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2 font-semibold text-cream focus:outline-none focus:ring-2 focus:ring-forest focus:ring-offset-2 disabled:opacity-50"
            data-cy="btn-sincronizar"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t("syncBoton")}
          </button>
          {sync.estado === "enCurso" && (
            <button
              type="button"
              onClick={sync.cancelar}
              className="rounded-lg border border-brown px-4 py-2 font-semibold focus:outline-none focus:ring-2 focus:ring-forest"
              data-cy="btn-cancelar-sync"
            >
              {t("syncCancelar")}
            </button>
          )}
        </div>

        {sync.estado === "enCurso" && (
          <progress
            value={sync.paso}
            max={sync.total}
            aria-label={t("progreso")}
            className="mt-4 h-2 w-full accent-forest"
          />
        )}

        {/* aria-live: el lector de pantalla anuncia cada cambio de estado */}
        <p aria-live="polite" className="mt-3 flex items-center gap-2" data-cy="estado-sync">
          {iconos[sync.estado]}
          {sync.estado === "enCurso"
            ? t("estado.enCurso", { fuente: sync.fuenteActual, paso: sync.paso + 1 > sync.total ? sync.total : sync.paso + 1, total: sync.total })
            : t(`estado.${sync.estado}`)}
        </p>
      </section>

      {/* 3. Indicadores por zona */}
      <section id="indicadores" aria-labelledby="indicadores-titulo" className="mt-10 scroll-mt-24">
        <h2 id="indicadores-titulo" className="text-2xl font-semibold">{t("indicadoresTitulo")}</h2>
        <p className="mt-2 text-sm">{t("indicadoresAyuda")}</p>
        <div className="mt-4 overflow-x-auto rounded-xl bg-white shadow">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{t("indicadoresTitulo")}</caption>
            <thead>
              <tr className="border-b border-tan">
                <th scope="col" className="p-3">{t("colZona")}</th>
                {INDICADORES.map((i) => (
                  <th scope="col" key={i} className="p-3">{t(`indicadores.${i}`)}</th>
                ))}
                <th scope="col" className="p-3">{t("colActualizado")}</th>
                <th scope="col" className="p-3">{t("colAcciones")}</th>
              </tr>
            </thead>
            <tbody>
              {zonas.map((z) => (
                <tr key={z.id} className="border-b border-tan/50" data-cy="fila-indicadores">
                  <th scope="row" className="p-3 font-semibold">{z.nombre}</th>
                  {INDICADORES.map((i) => (
                    <td key={i} className="p-3">{z[i] ?? "—"}</td>
                  ))}
                  <td className="p-3" data-cy="fecha-actualizacion">
                    {z.actualizadoEn ? formatoFecha(z.actualizadoEn, locale) : t("sinFecha")}
                  </td>
                  <td className="p-3">
                    <Link
                      href={`/${locale}/datos/${z.id}`}
                      aria-label={t("editarAria", { nombre: z.nombre })}
                      className="text-forest underline"
                      data-cy="link-editar-indicadores"
                    >
                      {t("editarIndicadores")}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Registro de actualizaciones */}
      <section id="registro" aria-labelledby="registro-titulo" className="mt-10 scroll-mt-24">
        <h2 id="registro-titulo" className="text-2xl font-semibold">{t("registroTitulo")}</h2>
        {registro.length === 0 ? (
          <p className="mt-3" data-cy="registro-vacio">{t("registroVacio")}</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {registro.map((r) => (
              <li key={r.id} className="rounded-lg bg-white p-3 text-sm shadow" data-cy="item-registro">
                <strong>{t(`tipo.${r.tipo}`)}</strong> · {t(`estadoCorto.${r.estado}`)} ·{" "}
                {r.tipo === "manual" ? r.detalle : t("detalleZonas", { count: Number(r.detalle) })} ·{" "}
                <time dateTime={r.fecha}>{formatoFecha(r.fecha, locale)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmarDialogo
        open={confirmOpen}
        titleId="sync-confirmar-titulo"
        title={t("syncConfirmarTitulo")}
        body={t("syncConfirmarTexto", { total: sync.total })}
        confirmLabel={t("syncConfirmar")}
        onConfirm={() => {
          setConfirmOpen(false);
          sync.iniciar();
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
