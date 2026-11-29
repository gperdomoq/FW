"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import {
  getPreferenciasNotificacion,
  guardarPreferenciasNotificacion,
  PREFERENCIAS_NOTIFICACION_POR_DEFECTO,
  type PreferenciasNotificacion as Prefs,
} from "@/services/notificaciones";

// Elegir por qué canal enterarse de las alertas
export default function PreferenciasNotificacion() {
  const t = useTranslations("Notificaciones");
  const { user } = useAuth();
  const userId = user?.id;

  const [prefs, setPrefs] = useState<Prefs>(PREFERENCIAS_NOTIFICACION_POR_DEFECTO);
  const [errorGuardar, setErrorGuardar] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let activo = true;
    getPreferenciasNotificacion()
      .then((datos) => {
        if (activo) setPrefs(datos);
      })
      .catch(() => {
        // si no cargan, se muestran las de por defecto
      });
    return () => {
      activo = false;
    };
  }, [userId]);

  async function actualizar(cambios: Partial<Prefs>) {
    const nuevas = { ...prefs, ...cambios };
    setPrefs(nuevas);
    setErrorGuardar(false);
    try {
      setPrefs(await guardarPreferenciasNotificacion(nuevas));
    } catch {
      setPrefs(prefs);
      setErrorGuardar(true);
    }
  }

  if (!user) return null;

  return (
    <div className="mt-6 rounded-xl bg-white p-5 shadow">
      <h2 className="font-semibold text-brown">{t("preferenciasTitulo")}</h2>
      <label className="mt-3 flex items-center gap-2 text-sm text-brown">
        <input
          type="checkbox"
          checked={prefs.enPlataforma}
          onChange={(e) => actualizar({ enPlataforma: e.target.checked })}
          data-cy="pref-notif-plataforma"
        />
        {t("preferenciaPlataforma")}
      </label>
      <label className="mt-2 flex items-center gap-2 text-sm text-brown">
        <input
          type="checkbox"
          checked={prefs.correo}
          onChange={(e) => actualizar({ correo: e.target.checked })}
          data-cy="pref-notif-correo"
        />
        {t("preferenciaCorreo")}
      </label>
      {errorGuardar && (
        <p role="alert" className="mt-3 text-sm text-red-700" data-cy="error-pref-notif">
          {t("errorPreferencias")}
        </p>
      )}
    </div>
  );
}
