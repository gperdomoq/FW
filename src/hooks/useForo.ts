"use client";

import { useSyncExternalStore } from "react";
import { getTemasForo, type TemaForo } from "@/lib/storage";

function subscribe(notify: () => void) {
  window.addEventListener("convive:foro", notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener("convive:foro", notify);
    window.removeEventListener("storage", notify);
  };
}

// El foro es contenido público (no depende de la sesión).
export function useForo(): { temas: TemaForo[]; loading: boolean } {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(getTemasForo()),
    () => "null",
  );
  if (snapshot === "null") return { temas: [], loading: true };
  return { temas: JSON.parse(snapshot) as TemaForo[], loading: false };
}
