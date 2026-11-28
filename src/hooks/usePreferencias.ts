
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import type { Preferences } from "@/lib/storage";
import { obtenerPreferencias } from "@/services/preferencias";

//preferencias del login
export function usePreferencias() {
  const { user, loading } = useAuth();
  const userId = user?.id ?? null;

  // guardo de QUIÉN son las preferencias: si cambia la sesión, lo anterior ya no sirve
  const [estado, setEstado] = useState<{
    userId: string | null;
    preferencias: Preferences | null;
  } | null>(null);

  useEffect(() => {
    let activo = true;
    (async () => {
      const cargadas = userId ? await obtenerPreferencias().catch(() => null) : null;
      if (activo) setEstado({ userId, preferencias: cargadas });
    })();
    return () => {
      activo = false;
    };
  }, [userId]);

  const listo = estado !== null && estado.userId === userId;
  return {
    preferencias: listo ? estado.preferencias : null,
    cargando: loading || !listo,
  };
}