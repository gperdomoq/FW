"use client";

import { useSyncExternalStore } from "react";
import { useAuth } from "@/lib/auth-context";
import { getFavoritos } from "@/lib/storage";

function subscribe(notify: () => void) {
  window.addEventListener("convive:favoritos", notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener("convive:favoritos", notify);
    window.removeEventListener("storage", notify);
  };
}

export function useFavoritos() {
  const { user } = useAuth();
  const snapshot = useSyncExternalStore(subscribe,
    () => JSON.stringify(user ? getFavoritos(user.id) : []), () => "[]");
  return JSON.parse(snapshot) as string[];
}
