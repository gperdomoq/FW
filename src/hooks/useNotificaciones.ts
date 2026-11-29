"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { getNotificaciones, type CanalNotificacion, type Notificacion } from "@/services/notificaciones";

// El cron del back revisa las alertas cada hora; aquí se vuelve a preguntar cada minuto para que la campana se 
// entere sin recargar la página.
const INTERVALO_MS = 60_000;

// Notificaciones de la persona. Se actualizan solas cuando algo cambia y cada cierto tiempo.
export function useNotificaciones(canal?: CanalNotificacion): Notificacion[] {
  const { user } = useAuth();
  const userId = user?.id;
  const [lista, setLista] = useState<Notificacion[]>([]);

  useEffect(() => {
    if (!userId) return;
    let activo = true;
    const cargar = () => {
      getNotificaciones(canal)
        .then((datos) => {
          if (activo) setLista(datos);
        })
        .catch(() => {
          // si falla seguimos mostrando lo último que se pudo cargar
        });
    };
    cargar();
    window.addEventListener("convive:notificaciones", cargar);
    const intervalo = window.setInterval(cargar, INTERVALO_MS);
    return () => {
      activo = false;
      window.removeEventListener("convive:notificaciones", cargar);
      window.clearInterval(intervalo);
    };
  }, [userId, canal]);

  // sin sesión no hay notificaciones que mostrar
  return userId ? lista : [];
}
