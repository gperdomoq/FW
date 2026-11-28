"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import {
  DEFAULT_PREFERENCIAS_NOTIFICACION,
  getPreferenciasNotificacion,
  guardarPreferenciasNotificacion,
  type PreferenciasNotificacion as Prefs,
} from "@/lib/storage";

function subscribe(notify: () => void) {
  window.addEventListener("convive:preferenciasNotificacion", notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener("convive:preferenciasNotificacion", notify);
    window.removeEventListener("storage", notify);
  };
}

// Elegir por qué canal enterarse de las alertas
export default function PreferenciasNotificacion() {
  const t = useTranslations("Notificaciones");
  const { user } = useAuth();

  const snapshot = useSyncExternalStore(
    subscribe,
    () => (user ? JSON.stringify(getPreferenciasNotificacion(user.id)) : "null"),
    () => "null",
  );
  const prefs: Prefs = snapshot === "null" ? DEFAULT_PREFERENCIAS_NOTIFICACION : JSON.parse(snapshot);

  function actualizar(cambios: Partial<Prefs>) {
    if (!user) return;
    guardarPreferenciasNotificacion(user.id, { ...prefs, ...cambios });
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
    </div>
  );
}
