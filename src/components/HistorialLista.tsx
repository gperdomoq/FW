"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Clock, Home, MapPin, Sparkles, Trash2, type LucideIcon } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import type { HistoryEntry, HistoryType } from "@/lib/storage";
import {
  eliminarEntrada,
  listarHistorial,
  vaciarHistorial,
} from "@/services/historial";
import { ConfirmarDialogo } from "./ConfirmarDialogo";

const TYPES: HistoryType[] = [
  "busqueda",
  "zona",
  "analisis",
  "comparacion",
  "apartamento",
  "asistente",
];


const ICONOS: Record<HistoryType, LucideIcon> = {
  zona: MapPin,
  apartamento: Home,
  asistente: Sparkles,
  busqueda: Clock,
  analisis: Clock,
  comparacion: Clock,
};

export default function HistorialLista() {
  const t = useTranslations("Historial");
  const locale = useLocale();
  const { user, loading } = useAuth();

  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [filter, setFilter] = useState<HistoryType | "all">("all");
  const [clearOpen, setClearOpen] = useState(false);
  // false hasta que el back responda: así no se muestra "sin actividad" por error
  const [cargado, setCargado] = useState(false);
  // true si el back falló al cargar, eliminar o vaciar
  const [fallo, setFallo] = useState(false);

  // HU09 pide hisotiral
  useEffect(() => {
    if (!user) return;
    let activo = true;
    listarHistorial()
      .then((lista) => {
        if (!activo) return;
        setEntries(lista);
        setCargado(true);
      })
      .catch(() => {
        if (!activo) return;
        setFallo(true);
        setCargado(true);
      });
    return () => {
      activo = false;
    };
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

  const visibles =
    filter === "all" ? entries : entries.filter((e) => e.type === filter);

  // HU11 si ya el back lo booro
  async function handleRemove(id: string) {
    setFallo(false);
    try {
      await eliminarEntrada(id);
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch {
      setFallo(true);
    }
  }

  // HU12
  async function handleClear() {
    setClearOpen(false);
    setFallo(false);
    try {
      await vaciarHistorial();
      setEntries([]);
    } catch {
      setFallo(true);
    }
  }

  // "Hoy, 14:23" / "Ayer, 18:42" / "22 sep, 09:10" — igual que en el Figma.
  function formatearFecha(iso: string): string {
    const fecha = new Date(iso);
    const ahora = new Date();
    const ayer = new Date(ahora);
    ayer.setDate(ahora.getDate() - 1);

    const hora = new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
    }).format(fecha);

    if (fecha.toDateString() === ahora.toDateString()) return `${t("hoy")}, ${hora}`;
    if (fecha.toDateString() === ayer.toDateString()) return `${t("ayer")}, ${hora}`;

    const fechaCorta = new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
    }).format(fecha);
    return `${fechaCorta}, ${hora}`;
  }

  return (
    <div className="px-8 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-5xl font-normal text-brown">{t("heading")}</h1>
        {entries.length > 0 && (
          <button
            type="button"
            data-cy="btn-vaciar-historial"
            onClick={() => setClearOpen(true)}
            className="flex items-center gap-1.5 rounded-full border border-red-700 px-4 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" /> {t("clearAll")}
          </button>
        )}
      </div>

      {fallo && (
        <p role="alert" data-cy="error-historial" className="mt-6 text-sm text-red-700">
          {t("error")}
        </p>
      )}

      {entries.length > 0 && (
        <div role="group" aria-label={t("heading")} className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            data-cy="filtro-all"
            onClick={() => setFilter("all")}
            aria-pressed={filter === "all"}
            className={`rounded-full border px-4 py-1.5 text-sm ${
              filter === "all" ? "border-forest bg-forest text-cream" : "border-tan bg-paper-warm text-brown"
            }`}
          >
            {t("filterAll")}
          </button>
          {TYPES.map((type) => (
            <button
              key={type}
              type="button"
              data-cy={`filtro-${type}`}
              onClick={() => setFilter(type)}
              aria-pressed={filter === type}
              className={`rounded-full border px-4 py-1.5 text-sm ${
                filter === type ? "border-forest bg-forest text-cream" : "border-tan bg-paper-warm text-brown"
              }`}
            >
              {t(`types.${type}`)}
            </button>
          ))}
        </div>
      )}

      {cargado && !fallo && entries.length === 0 && (
        <p className="mt-8 text-brown/70" data-cy="historial-vacio">
          {t("empty")}
        </p>
      )}
      {entries.length > 0 && visibles.length === 0 && (
        <p className="mt-8 text-brown/70" data-cy="historial-filtro-vacio">
          {t("emptyFiltered")}
        </p>
      )}

      <ul className="mt-6 overflow-hidden rounded-3xl border border-tan bg-paper-warm">
        {visibles.map((entry, index) => {
          const Icono = ICONOS[entry.type];
          const contenido = (
            <>
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest-tint"
              >
                <Icono className="h-5 w-5 text-forest" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs uppercase tracking-wide text-brown/40">
                  {t(`types.${entry.type}`)} · {formatearFecha(entry.createdAt)}
                </span>
                <span className="block truncate font-semibold text-brown">{entry.label}</span>
              </span>
            </>
          );

          return (
            <li
              key={entry.id}
              data-cy="item-historial"
              className={`flex items-center gap-3 px-6 py-4 ${
                index < visibles.length - 1 ? "border-b border-tan/40" : ""
              }`}
            >
              {entry.href ? (
                <Link
                  href={entry.href}
                  data-cy="link-historial-entrada"
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  {contenido}
                  <ArrowRight className="h-4 w-4 shrink-0 text-brown/30" aria-hidden="true" />
                </Link>
              ) : (
                <div className="flex min-w-0 flex-1 items-center gap-3">{contenido}</div>
              )}
              <button
                type="button"
                data-cy="btn-eliminar-entrada"
                onClick={() => handleRemove(entry.id)}
                aria-label={`${t("deleteEntry")}: ${entry.label}`}
                className="shrink-0 rounded-full p-2 text-brown/40 hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>

      <ConfirmarDialogo
        open={clearOpen}
        titleId="confirm-clear-title"
        title={t("confirmClearTitle")}
        body={t("confirmClearBody")}
        confirmLabel={t("clearAll")}
        onCancel={() => setClearOpen(false)}
        onConfirm={handleClear}
      />
    </div>
  );
}