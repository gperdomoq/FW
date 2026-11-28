"use client";

import { useEffect } from "react";

// Cuando React ya tomó el control de la página (hidratación), marca el <html>.
// Las pruebas E2E esperan esta marca antes de escribir o hacer clic (ver cypress/support/commands.ts).
export default function MarcaHidratacion() {
  useEffect(() => {
    document.documentElement.setAttribute("data-hidratado", "true");
  }, []);
  return null;
}
