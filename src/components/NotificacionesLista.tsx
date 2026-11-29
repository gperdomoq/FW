"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import {
  eliminarNotificacion,
  marcarNotificacionLeida,
  marcarTodasLasNotificacionesLeidas,
} from "@/services/notificaciones";
import { useNotificaciones } from "@/hooks/useNotificaciones";
import PreferenciasNotificacion from "@/components/PreferenciasNotificacion";

type Filtro = "todas" | "noLeidas";

export default function NotificacionesLista() {
  const t = useTranslations("Notificaciones");
  const locale = useLocale();
  const { user, loading } = useAuth();
  // las de la plataforma van arriba; las de correo (simuladas) en su propia sección
  const notificaciones = useNotificaciones("plataforma");
  const correos = useNotificaciones("correo");
  const [filtro, setFiltro] = useState<Filtro>("todas");
  // true si el back no pudo marcar o borrar una notificación
  const [errorAccion, setErrorAccion] = useState(false);

  // si falla, la lista queda como estaba y se avisa
  async function intentar(accion: () => Promise<void>) {
    setErrorAccion(false);
    try {
      await accion();
    } catch {
      setErrorAccion(true);
    }
  }

  if (loading) return null;

  if (!user) {
    return (
      <p className="px-8 py-10">
        {t("needLogin")}{" "}
        <Link href={`/${locale}/login`} className="underline">
          {t("goLogin")}
        </Link>
      </p>
    );
  }

  const visibles = filtro === "todas" ? notificaciones : notificaciones.filter((n) => !n.leida);
  const dateFormatter = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-brown">{t("heading")}</h1>
        {notificaciones.some((n) => !n.leida) && (
          <button
            type="button"
            onClick={() => intentar(marcarTodasLasNotificacionesLeidas)}
            className="rounded-lg border border-forest px-3 py-1.5 text-sm font-medium text-forest hover:bg-tan/10"
            data-cy="btn-marcar-todas-leidas"
          >
            {t("marcarTodasLeidas")}
          </button>
        )}
      </div>

      <PreferenciasNotificacion/>

      {errorAccion && (
        <p role="alert" className="mt-4 text-red-700" data-cy="error-accion-notificacion">
          {t("errorAccion")}
        </p>
      )}

      <div role="group" aria-label={t("heading")} className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          data-cy="filtro-todas"
          onClick={() => setFiltro("todas")}
          aria-pressed={filtro === "todas"}
          className={`rounded-full border px-4 py-1.5 text-sm ${
            filtro === "todas" ? "border-forest bg-forest text-cream" : "border-tan bg-white text-brown"
          }`}
        >
          {t("filtroTodas")}
        </button>
        <button
          type="button"
          data-cy="filtro-no-leidas"
          onClick={() => setFiltro("noLeidas")}
          aria-pressed={filtro === "noLeidas"}
          className={`rounded-full border px-4 py-1.5 text-sm ${
            filtro === "noLeidas" ? "border-forest bg-forest text-cream" : "border-tan bg-white text-brown"
          }`}
        >
          {t("filtroNoLeidas")}
        </button>
      </div>

      {notificaciones.length === 0 && (
        <p className="mt-8 text-brown/70" data-cy="notificaciones-vacio">
          {t("empty")}
        </p>
      )}
      {notificaciones.length > 0 && visibles.length === 0 && (
        <p className="mt-8 text-brown/70" data-cy="notificaciones-filtro-vacio">
          {t("emptyFiltered")}
        </p>
      )}

      <ul className="mt-6 overflow-hidden rounded-2xl bg-white shadow">
        {visibles.map((n, index) => (
          <li
            key={n.id}
            data-cy="item-notificacion-lista"
            className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 ${
              index < visibles.length - 1 ? "border-b border-tan/40" : ""
            } ${n.leida ? "" : "bg-[#F6F2E7]"}`}
          >
            <div>
              <p className={n.leida ? "text-brown/70" : "font-medium text-brown"}>
                {t("mensajeAlertaZona", {
                  zona: n.zonaNombre,
                  indicador: t(`indicadores.${n.indicador}`),
                  comparacion: t(n.condicion === "mayorQue" ? "comparacionMayorQue" : "comparacionMenorQue"),
                  umbral: n.umbral,
                  valor: n.valor,
                })}
              </p>
              <p className="text-xs text-brown/40">{dateFormatter.format(new Date(n.createdAt))}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {n.zonaId && (
                <Link href={`/${locale}/zonas/${n.zonaId}`} className="text-sm font-medium text-forest underline">
                  {t("verZona")}
                </Link>
              )}
              {!n.leida && (
                <button
                  type="button"
                  onClick={() => intentar(() => marcarNotificacionLeida(n.id))}
                  className="text-sm font-medium text-forest underline"
                  data-cy="btn-marcar-leida"
                >
                  {t("marcarLeida")}
                </button>
              )}
              <button
                type="button"
                onClick={() => intentar(() => eliminarNotificacion(n.id))}
                className="text-sm text-red-700 hover:underline"
                data-cy="btn-eliminar-notificacion"
              >
                {t("eliminar")}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <section className="mt-10">
        <h2 className="text-xl font-semibold text-brown">{t("correosTitulo")}</h2>
        <p className="mt-1 text-sm text-brown/60">{t("correosIntro")}</p>
        {correos.length === 0 ? (
          <p className="mt-4 text-brown/70" data-cy="correos-vacio">
            {t("correosVacio")}
          </p>
        ) : (
          <ul className="mt-4 overflow-hidden rounded-2xl bg-white shadow">
            {correos.map((c, index) => (
              <li
                key={c.id}
                data-cy="item-correo-simulado"
                className={`px-6 py-4 ${index < correos.length - 1 ? "border-b border-tan/40" : ""}`}
              >
                <p className="font-medium text-brown">{t("correoAsunto", { zona: c.zonaNombre })}</p>
                <p className="mt-1 text-sm text-brown/70">
                  {t("mensajeAlertaZona", {
                    zona: c.zonaNombre,
                    indicador: t(`indicadores.${c.indicador}`),
                    comparacion: t(c.condicion === "mayorQue" ? "comparacionMayorQue" : "comparacionMenorQue"),
                    umbral: c.umbral,
                    valor: c.valor,
                  })}
                </p>
                <p className="mt-1 text-xs text-brown/40">{dateFormatter.format(new Date(c.createdAt))}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
