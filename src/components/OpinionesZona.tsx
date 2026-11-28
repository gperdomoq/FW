"use client";
import { useOpinionesZona } from "@/hooks/useOpiniones";
import Opiniones from "./Opiniones";
export default function OpinionesZona({ zonaId }: { zonaId: string }) {
  const { opiniones, loading, error } = useOpinionesZona();
  return <Opiniones id={zonaId} zona opiniones={opiniones.filter(o => o.zonaId === zonaId)} loading={loading} error={error} />;
}
