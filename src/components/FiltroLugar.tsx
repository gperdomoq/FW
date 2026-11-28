"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { lugaresFrecuentes } from "@/data/lugares";
import { buscarLugar, type Lugar } from "@/services/lugares";

type Props = {
  lugar: Lugar | null;
  onLugar: (lugar: Lugar | null) => void;
  radioKm: string;
  onRadioKm: (km: string) => void;
  modoMapa: boolean;
  onModoMapa: (activo: boolean) => void;
};

// Filtro "Cerca de un lugar": lugar frecuente, dirección escrita o punto en el mapa
export default function FiltroLugar({ lugar, onLugar, radioKm, onRadioKm, modoMapa, onModoMapa }: Props) {
  const t = useTranslations("Mapa");
  const [texto, setTexto] = useState("");
  const [resultados, setResultados] = useState<Lugar[]>([]);
  const [estado, setEstado] = useState<"inactivo" | "buscando" | "listo" | "error">("inactivo");

  async function handleBuscar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (texto.trim().length < 3) return;
    setEstado("buscando");
    try {
      setResultados(await buscarLugar(texto.trim()));
      setEstado("listo");
    } catch {
      setEstado("error");
    }
  }

  function elegir(l: Lugar) {
    onLugar(l);
    setResultados([]);
    setEstado("inactivo");
  }

  return (
    <fieldset className="mt-4 min-w-0 rounded-lg border border-tan p-4">
      <legend className="px-1 font-semibold">{t("lugarTitulo")}</legend>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* 1. Lugares frecuentes */}
        <div>
          <label htmlFor="lugar-frecuente" className="block text-sm">{t("lugarFrecuente")}</label>
          <select
            id="lugar-frecuente"
            value={lugaresFrecuentes.some((l) => l.nombre === lugar?.nombre) ? lugar?.nombre : ""}
            onChange={(e) => {
              const l = lugaresFrecuentes.find((x) => x.nombre === e.target.value);
              onLugar(l ?? null);
            }}
            className="mt-1 w-full rounded-lg border border-tan bg-cream px-3 py-2"
            data-cy="lugar-frecuente"
          >
            <option value="">{t("elegirLugar")}</option>
            {lugaresFrecuentes.map((l) => (
              <option key={l.nombre} value={l.nombre}>{l.nombre}</option>
            ))}
          </select>
        </div>

        {/* Distancia máxima */}
        <div>
          <label htmlFor="radio-km" className="block text-sm">{t("distanciaMax")}</label>
          <select
            id="radio-km"
            value={radioKm}
            onChange={(e) => onRadioKm(e.target.value)}
            className="mt-1 w-full rounded-lg border border-tan bg-cream px-3 py-2"
            data-cy="radio-km"
          >
            {["1", "2", "3", "5", "10"].map((km) => (
              <option key={km} value={km}>{t("km", { km })}</option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. Buscar una dirección o lugar escrito */}
      <form onSubmit={handleBuscar} className="mt-4" role="search">
        <label htmlFor="buscar-lugar" className="block text-sm">{t("buscarLugar")}</label>
        <div className="mt-1 flex gap-2">
          <input
            id="buscar-lugar"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={t("buscarLugarEjemplo")}
            className="min-w-0 flex-1 rounded-lg border border-tan bg-cream px-3 py-2"
            data-cy="input-buscar-lugar"
          />
          <button
            type="submit"
            disabled={estado === "buscando" || texto.trim().length < 3}
            className="rounded-lg bg-forest px-4 py-2 font-semibold text-cream disabled:opacity-50"
            data-cy="btn-buscar-lugar"
          >
            {t("buscar")}
          </button>
        </div>
      </form>

      <div aria-live="polite" className="mt-2 text-sm">
        {estado === "buscando" && <p>{t("buscando")}</p>}
        {estado === "error" && <p className="text-red-700">{t("errorBusqueda")}</p>}
        {estado === "listo" && resultados.length === 0 && <p data-cy="sin-lugares">{t("sinLugares")}</p>}
      </div>
      {resultados.length > 0 && (
        <ul className="mt-2 space-y-1">
          {resultados.map((r) => (
            <li key={`${r.lat},${r.lng}`}>
              <button
                type="button"
                onClick={() => elegir(r)}
                className="w-full rounded-lg border border-tan bg-white px-3 py-2 text-left text-sm hover:border-forest focus:outline-none focus:ring-2 focus:ring-forest"
                data-cy="resultado-lugar"
              >
                {r.nombre}
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* 3. Elegir el punto en el mapa */}
      <button
        type="button"
        onClick={() => onModoMapa(!modoMapa)}
        aria-pressed={modoMapa}
        className={`mt-4 rounded-lg border px-4 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-forest ${
          modoMapa ? "border-forest bg-forest text-cream" : "border-forest text-forest"
        }`}
        data-cy="btn-elegir-en-mapa"
      >
        {modoMapa ? t("modoMapaActivo") : t("elegirEnMapa")}
      </button>

      {/* Lugar elegido */}
      {lugar && (
        <p role="status" className="mt-4 text-sm" data-cy="lugar-elegido">
          {t("lugarActivo", { km: radioKm, nombre: lugar.nombre })}{" "}
          <button type="button" onClick={() => onLugar(null)} className="text-forest underline" data-cy="btn-quitar-lugar">
            {t("quitarLugar")}
          </button>
        </p>
      )}
    </fieldset>
  );
}
