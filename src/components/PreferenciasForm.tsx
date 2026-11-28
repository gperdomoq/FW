"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  Check,
  RotateCcw,
  Shield,
  ShoppingBag,
  Train,
  Utensils,
  Wallet,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DEFAULT_PREFERENCES, Preferences } from "@/lib/storage";
import {
  guardarPreferencias,
  obtenerPreferencias,
  restablecerPreferencias,
} from "@/services/preferencias";
import { ConfirmarDialogo } from "./ConfirmarDialogo";

const CRITERIOS = Object.keys(DEFAULT_PREFERENCES) as (keyof Preferences)[];

// Un ícono por criterio, igual que en el prototipo de Figma.
const ICONOS: Record<keyof Preferences, LucideIcon> = {
  transporte: Train,
  precio: Wallet,
  seguridad: Shield,
  calidadAire: Wind,
  restaurantesOcio: Utensils,
  serviciosEsenciales: ShoppingBag,
};

export default function PreferenciasForm() {
  const t = useTranslations("Preferencias");
  const locale = useLocale();
  const { user, loading } = useAuth();

  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [mensaje, setMensaje] = useState("");
  // true si el back falló al cargar, guardar o restablecer
  const [fallo, setFallo] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const tocados = useRef<Partial<Preferences>>({});

  const levelsShort = t.raw("levelsShort") as string[];

  // HU07: al abrir la pantalla se piden las preferencias al back.
  useEffect(() => {
    if (!user) return;
    let activo = true;
    obtenerPreferencias()
      .then((guardadas) => {
        // valen las del back, menos lo que la persona ya cambió mientras tanto
        if (activo) setPrefs({ ...guardadas, ...tocados.current });
      })
      .catch(() => {
        if (activo) setFallo(true);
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

  // HU05 y HU06: se manda todo con PUT y se muestra lo que el back guardó
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFallo(false);
    try {
      setPrefs(await guardarPreferencias(prefs));
      tocados.current = {}; // ya quedó guardado: lo del back vuelve a mandar
      setMensaje(t("saved"));
      setJustSaved(true);
      setTimeout(() => setMensaje(""), 2500);
    } catch {
      setFallo(true);
    }
  }

  // HU08
  async function handleReset() {
    setConfirmOpen(false);
    setFallo(false);
    try {
      setPrefs(await restablecerPreferencias());
      tocados.current = {};
      setMensaje(t("resetDone"));
      setTimeout(() => setMensaje(""), 2500);
    } catch {
      setFallo(true);
    }
  }

  return (
    <div className="px-4 py-10 md:px-8">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-5xl font-normal text-brown">{t("heading")}</h1>
        <p className="mt-1 text-espresso-muted">{t("subtitle")}</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3">
          {CRITERIOS.map((c) => {
            const Icono = ICONOS[c];
            return (
              <div key={c} className="tarjeta p-5 sm:p-5">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-tint">
                    <Icono className="h-5 w-5 text-forest" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-brown">
                      {t(`cats.${c}.label`)}
                    </p>
                    <p className="text-xs text-espresso-muted">{t(`cats.${c}.desc`)}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-forest-tint px-2.5 py-1 text-xs font-semibold text-forest">
                    {levelsShort[prefs[c] - 1]}
                  </span>
                </div>

                <div
                  role="group"
                  aria-label={t(`cats.${c}.label`)}
                  className="grid grid-cols-5 gap-1.5"
                >
                  {levelsShort.map((lv, i) => {
                    const seleccionado = prefs[c] === i + 1;
                    return (
                      <button
                        key={i}
                        type="button"
                        data-cy={`pref-${c}-${i + 1}`}
                        aria-pressed={seleccionado}
                        onClick={() => {
                          tocados.current[c] = i + 1;
                          setPrefs((p) => ({ ...p, [c]: i + 1 }));
                          setMensaje("");
                        }}
                        className={
                          seleccionado
                            ? "h-9 rounded-xl bg-forest text-xs font-medium text-cream shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-forest focus:ring-offset-1"
                            : "h-9 rounded-xl border border-tan/40 bg-cream text-xs font-medium text-brown/60 transition-all hover:border-tan hover:text-brown focus:outline-none focus:ring-2 focus:ring-forest focus:ring-offset-1"
                        }
                      >
                        {lv}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button type="submit" className="btn-primario">
              {t("save")}
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="btn-secundario"
            >
              <RotateCcw className="h-3.5 w-3.5" /> {t("reset")}
            </button>
            {mensaje && (
              <span
                role="status"
                data-cy="mensaje-preferencias"
                className="flex items-center gap-1.5 text-sm text-forest"
              >
                <Check className="h-4 w-4" /> {mensaje}
              </span>
            )}
            {fallo && (
              <span
                role="alert"
                data-cy="error-preferencias"
                className="text-sm text-red-700"
              >
                {t("error")}
              </span>
            )}
          </div>

          {justSaved && (
            <p className="mt-3 text-sm">
              <Link
                href={`/${locale}/analisis`}
                data-cy="link-ver-analisis"
                className="font-medium text-forest hover:underline"
              >
                {t("verAnalisis")} →
              </Link>
            </p>
          )}
        </form>
      </div>

      <ConfirmarDialogo
        open={confirmOpen}
        titleId="reset-title"
        title={t("confirmResetTitle")}
        body={t("confirmResetBody")}
        confirmLabel={t("reset")}
        onConfirm={handleReset}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}