"use client";

import { useSyncExternalStore } from "react";
import { useAuth } from "@/lib/auth-context";
import { getNotificaciones, type Notificacion } from "@/lib/storage";

function subscribe(notify: () => void) {
  window.addEventListener("convive:notificaciones", notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener("convive:notificaciones", notify);
    window.removeEventListener("storage", notify);
  };
}

// Lista de notificaciones del usuario, actualizada en cualquier componente
// apenas se crea, se lee o se borra una (mismo mecanismo que useFavoritos).
export function useNotificaciones(): Notificacion[] {
  const { user } = useAuth();
  const snapshot = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(user ? getNotificaciones(user.id) : []),
    () => "[]",
  );
  return JSON.parse(snapshot) as Notificacion[];
}
