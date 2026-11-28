"use client";

import { useSyncExternalStore } from "react";
import { useAuth } from "@/lib/auth-context";
import { getCorreosSimulados, type CorreoSimulado } from "@/lib/storage";

function subscribe(notify: () => void) {
  window.addEventListener("convive:correos", notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener("convive:correos", notify);
    window.removeEventListener("storage", notify);
  };
}

// Mismo patrón que useNotificaciones
export function useCorreosSimulados(): CorreoSimulado[] {
  const { user } = useAuth();
  const snapshot = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(user ? getCorreosSimulados(user.id) : []),
    () => "[]",
  );
  return JSON.parse(snapshot) as CorreoSimulado[];
}
