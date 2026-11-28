
import { pedir } from "@/lib/api";
import type { Preferences } from "@/lib/storage";

// HU07 si no hay valores defecto
export function obtenerPreferencias(): Promise<Preferences> {
  return pedir<Preferences>("/preferencias/me");
}

// HU05 y HU06: PUT
export function guardarPreferencias(preferencias: Preferences): Promise<Preferences> {
  return pedir<Preferences>("/preferencias/me", {
    method: "PUT",
    body: JSON.stringify(preferencias),
  });
}

// HU08: restablecer devuelve los valores por defecto
export function restablecerPreferencias(): Promise<Preferences> {
  return pedir<Preferences>("/preferencias/me/reset", { method: "POST" });
}