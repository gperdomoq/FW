"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import { crearAlertaDeEjemplo } from "@/lib/alertas";
import { actualizarAlerta, eliminarAlerta, getAlertas, type Alerta } from "@/lib/storage";
import { getZonas, type Zona } from "@/services/zonas";
import { ConfirmarDialogo } from "./ConfirmarDialogo";

export default function AlertasLista({ mensaje }: { mensaje?: string | null }) {
  const t = useTranslations("Alertas");
  const locale = useLocale();
  const { user, loading } = useAuth();

  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [zonas, setZonas] = useState<Zona[]>([]);
  const [cargandoDatos, setCargandoDatos] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);
  const [aEliminar, setAEliminar] = useState<Alerta | null>(null);

  useEffect(() => {
    if (!user) return;
    getZonas().then((data) => {
              setZonas(data);
              setAlertas(getAlertas(user.id));
              setErrorCarga(false);
      })
      .catch(() => setErrorCarga(true))
      .finally(() => setCargandoDatos(false));
  }, [user]);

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

  function nombreZona(zonaId: string): string {
    return zonas.find((z) => z.id === zonaId)?.nombre ?? zonaId;
  }

  function alternarActiva(alerta: Alerta) {
    actualizarAlerta(user!.id, alerta.id, { activa: !alerta.activa });
    setAlertas(getAlertas(user!.id));
  }

  async function cargarEjemplo() {
    await crearAlertaDeEjemplo(user!.id);
    setAlertas(getAlertas(user!.id));
  }

  function handleEliminar() {
    if (!aEliminar) return;
    eliminarAlerta(user!.id, aEliminar.id);
    setAlertas(getAlertas(user!.id));
    setAEliminar(null);
  }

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
        <Link
          href={`/${locale}/alertas/nueva`}
          className="rounded-lg bg-forest px-4 py-2 font-semibold text-cream"
          data-cy="link-nueva-alerta"
        >
          {t("nueva")}
        </Link>
      </div>
      <p className="mt-2 text-brown/70">{t("intro")}</p>
      {mensaje && (
        <p role="status" className="mt-4 rounded bg-green-100 p-3 text-green-800" data-cy="msg-alerta">
          {mensaje}
        </p>
      )}

      {cargandoDatos && <p role="status" className="mt-6">{t("cargando")}</p>}
      {!cargandoDatos && errorCarga && (
        <p role="alert" className="mt-6 text-red-700">{t("errorCarga")}</p>
      )}

      {!cargandoDatos && !errorCarga && alertas.length === 0 && (
        <div className="mt-8">
          <p className="text-brown/70" data-cy="alertas-vacio">
            {t("empty")}
          </p>
          <button
            type="button"
            onClick={cargarEjemplo}
            className="mt-3 text-sm font-medium text-forest underline"
            data-cy="btn-cargar-ejemplo"
          >
            {t("cargarEjemplo")}
          </button>
        </div>
      )}

      {!cargandoDatos && !errorCarga && alertas.length > 0 && (
        <ul className="mt-6 overflow-hidden rounded-2xl bg-white shadow">
          {alertas.map((alerta, index) => (
            <li
              key={alerta.id}
              data-cy="item-alerta"
              className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 ${
                index < alertas.length - 1 ? "border-b border-tan/40" : ""
              }`}
            >
              <div>
                <p className="font-semibold text-brown">{nombreZona(alerta.zonaId)}</p>
                <p className="text-sm text-brown/70">
                  {t("condicionTexto", {
                    indicador: t(`indicadores.${alerta.indicador}`),
                    condicion: alerta.condicion,
                    umbral: alerta.umbral,
                  })}
                </p>
                <p className="text-xs text-brown/40">
                  {alerta.ultimoDisparo
                    ? t("disparadaEl", { fecha: dateFormatter.format(new Date(alerta.ultimoDisparo)) })
                    : t("sinRevisar")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    alerta.activa ? "bg-green-100 text-green-800" : "bg-tan/40 text-brown/70"
                  }`}
                >
                  {alerta.activa ? t("activa") : t("inactiva")}
                </span>
                <button
                  type="button"
                  onClick={() => alternarActiva(alerta)}
                  className="text-sm font-medium text-forest underline"
                  data-cy="btn-alternar-alerta"
                >
                  {alerta.activa ? t("pausar") : t("activar")}
                </button>
                <Link
                  href={`/${locale}/alertas/${alerta.id}/editar`}
                  aria-label={t("editarAria", { zona: nombreZona(alerta.zonaId) })}
                  className="text-sm font-medium text-forest underline"
                  data-cy="btn-editar-alerta"
                >
                  {t("editar")}
                </Link>
                <button
                  type="button"
                  onClick={() => setAEliminar(alerta)}
                  aria-label={t("eliminarAria", { zona: nombreZona(alerta.zonaId) })}
                  className="text-sm text-red-700 hover:underline"
                  data-cy="btn-eliminar-alerta"
                >
                  {t("eliminar")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmarDialogo
        open={aEliminar !== null}
        titleId="confirm-delete-alerta-title"
        title={t("confirmarEliminarTitulo")}
        body={t("confirmarEliminarTexto")}
        confirmLabel={t("eliminar")}
        onCancel={() => setAEliminar(null)}
        onConfirm={handleEliminar}
      />
    </div>
  );
}
