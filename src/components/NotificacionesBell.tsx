"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import { marcarNotificacionLeida } from "@/services/notificaciones";
import { useNotificaciones } from "@/hooks/useNotificaciones";

const MAX_VISIBLES = 5;

// Campana de notificaciones del header: muestra las últimas alertas disparadas (R13) y un contador de las que 
// no se han leído.
export function NotificacionesBell() {
  const t = useTranslations("Notificaciones");
  const locale = useLocale();
  const { user } = useAuth();
  // la campana solo muestra las de la plataforma
  const notificaciones = useNotificaciones("plataforma");

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (!user) return null;

  const sinLeer = notificaciones.filter((n) => !n.leida).length;
  const visibles = notificaciones.slice(0, MAX_VISIBLES);
  const dateFormatter = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        data-cy="btn-notificaciones"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={sinLeer > 0 ? t("abrirConNoLeidas", { count: sinLeer }) : t("abrir")}
        className="relative flex h-8 w-8 items-center justify-center rounded-full text-forest hover:bg-tan/20"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {sinLeer > 0 && (
          <span
            data-cy="badge-notificaciones"
            className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-700 px-1 text-[10px] font-semibold text-white"
          >
            {sinLeer > 9 ? "9+" : sinLeer}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          data-cy="menu-notificaciones"
          className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-tan bg-cream shadow-md"
        >
          <div className="border-b border-tan px-4 py-3">
            <p className="text-sm font-semibold text-brown">{t("heading")}</p>
          </div>

          {visibles.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-brown/60" data-cy="notificaciones-vacio">
              {t("empty")}
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {visibles.map((n) => (
                <li key={n.id} className="border-b border-tan/40 last:border-b-0">
                  <Link
                    href={n.zonaId ? `/${locale}/zonas/${n.zonaId}` : `/${locale}/notificaciones`}
                    role="menuitem"
                    data-cy="item-notificacion"
                    onClick={() => {
                      // si no se pudo marcar, igual se abre la zona; queda sin leer
                      marcarNotificacionLeida(n.id).catch(() => {});
                      setOpen(false);
                    }}
                    className={`block px-4 py-2.5 text-sm hover:bg-[#EDE8DB] ${n.leida ? "text-brown/60" : "font-medium text-brown"}`}
                  >
                    <p>
                      {t("mensajeAlertaZona", {
                        zona: n.zonaNombre,
                        indicador: t(`indicadores.${n.indicador}`),
                        comparacion: t(n.condicion === "mayorQue" ? "comparacionMayorQue" : "comparacionMenorQue"),
                        umbral: n.umbral,
                        valor: n.valor,
                      })}
                    </p>
                    <p className="mt-0.5 text-xs text-brown/40">{dateFormatter.format(new Date(n.createdAt))}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <Link
            href={`/${locale}/notificaciones`}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block border-t border-tan px-4 py-2.5 text-center text-sm font-medium text-forest hover:bg-[#EDE8DB]"
          >
            {t("verTodas")}
          </Link>
        </div>
      )}
    </div>
  );
}
