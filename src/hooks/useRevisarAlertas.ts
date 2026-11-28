"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth-context";
import { revisarAlertas } from "@/lib/alertas";

// Simula el proceso automático que en el ciclo 2 hará el back con un cron
// job: apenas el usuario entra a la app (con sesión iniciada), se revisan
// sus alertas contra los datos actuales de las zonas y, si alguna condición
// se cumple, se generan notificaciones (ver lib/alertas.ts).
//
// Se ejecuta una sola vez por sesión de navegación gracias al ref: el
// Header (que usa este hook) vive en el layout y no se vuelve a montar al
// cambiar de página dentro de la app.
export function useRevisarAlertas(): void {
  const { user } = useAuth();
  const revisada = useRef(false);

  useEffect(() => {
    if (!user || revisada.current) return;
    revisada.current = true;
    revisarAlertas(user.id).catch(() => {
      // si falla la revisión automática no interrumpimos la navegación;
      // el usuario puede volver a intentarlo entrando a "Mis alertas"
      revisada.current = false;
    });
  }, [user]);
}
