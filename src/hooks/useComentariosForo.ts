"use client";

import { useSyncExternalStore } from "react";
import { getComentariosForo, type ComentarioForo } from "@/lib/storage";

function subscribe(notify: () => void) {
  window.addEventListener("convive:comentariosForo", notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener("convive:comentariosForo", notify);
    window.removeEventListener("storage", notify);
  };
}

export function useComentariosForo(temaId: string): { comentarios: ComentarioForo[]; loading: boolean } {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(getComentariosForo(temaId)),
    () => "null",
  );
  if (snapshot === "null") return { comentarios: [], loading: true };
  return { comentarios: JSON.parse(snapshot) as ComentarioForo[], loading: false };
}
