"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useForo } from "@/hooks/useForo";
import { useZonas } from "@/hooks/useZonas";
import { getComentarios } from "@/services/foro";

type Props = { zonaIdInicial: string };

// Lista de temas del foro
export default function ForoLista({ zonaIdInicial }: Props) {
  const t = useTranslations("Foro");
  const locale = useLocale();
  const { temas, loading, error } = useForo();
  const { zonas } = useZonas();
  const [zonaId, setZonaId] = useState(zonaIdInicial);
  const [palabraClave, setPalabraClave] = useState("");

  // cuántos comentarios tiene cada tema
  const [conteoComentarios, setConteoComentarios] = useState<Record<string, number>>({});
  useEffect(() => {
    let activo = true;
    Promise.all(
      temas.map((tema) =>
        getComentarios(tema.id)
          .then((comentarios) => [tema.id, comentarios.length] as const)
          .catch(() => [tema.id, 0] as const),
      ),
    ).then((pares) => {
      if (activo) setConteoComentarios(Object.fromEntries(pares));
    });
    return () => {
      activo = false;
    };
  }, [temas]);

  const texto = palabraClave.trim().toLowerCase();
  const visibles = temas.filter((tema) => {
    const coincideZona = !zonaId || tema.zonaId === zonaId;
    const coincideTexto = texto === "" || `${tema.titulo} ${tema.contenido}`.toLowerCase().includes(texto);
    return coincideZona && coincideTexto;
  });

  const dateFormatter = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });

  return (
    <div className="px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-brown">{t("heading")}</h1>
        <Link
          href={`/${locale}/foro/nuevo${zonaId ? `?zonaId=${zonaId}` : ""}`}
          className="rounded-lg bg-forest px-4 py-2 font-semibold text-cream"
          data-cy="link-nuevo-tema"
        >
          {t("nuevoTema")}
        </Link>
      </div>
      <p className="mt-2 text-brown/70">{t("intro")}</p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:max-w-xl">
        <div>
          <label htmlFor="buscar-tema-foro" className="block text-sm">{t("buscarTema")}</label>
          <input
            id="buscar-tema-foro"
            value={palabraClave}
            onChange={(e) => setPalabraClave(e.target.value)}
            placeholder={t("buscarTemaPlaceholder")}
            className="mt-1 w-full rounded-lg border border-tan bg-white px-3 py-2"
            data-cy="buscar-tema-foro"
          />
        </div>

        <div>
          <label htmlFor="filtro-zona-foro" className="block text-sm">{t("filtroZona")}</label>
          <select
            id="filtro-zona-foro"
            value={zonaId}
            onChange={(e) => setZonaId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-tan bg-white px-3 py-2"
            data-cy="filtro-zona-foro"
          >
            <option value="">{t("todasLasZonas")}</option>
            {zonas.map((z) => (
              <option key={z.id} value={z.id}>{z.nombre}</option>
            ))}
          </select>
        </div>
      </div>

      {loading && <p role="status" className="mt-6">{t("cargando")}</p>}

      {!loading && error && (
        <p role="alert" className="mt-6 text-red-700" data-cy="foro-error">{t("errorCarga")}</p>
      )}

      {!loading && !error && visibles.length === 0 && (
        <p className="mt-8 text-brown/70" data-cy="foro-vacio">
          {t("empty")}
        </p>
      )}

      <ul className="mt-6 space-y-3">
        {visibles.map((tema) => (
          <li key={tema.id} className="rounded-xl bg-white p-5 shadow" data-cy="item-tema-foro">
            <Link href={`/${locale}/foro/${tema.id}`} className="text-lg font-semibold text-forest hover:underline">
              {tema.titulo}
            </Link>
            <p className="mt-1 text-sm text-brown/60">
              {tema.zonaNombre ? t("sobreZona", { zona: tema.zonaNombre }) : t("temaGeneral")}
              {" · "}
              {t("publicadoPor", { autor: tema.autor })}
              {" · "}
              {dateFormatter.format(new Date(tema.createdAt))}
            </p>
            <p className="mt-2 line-clamp-2 text-brown/80">{tema.contenido}</p>
            <p className="mt-2 text-sm text-forest">
              {t("comentarios", { count: conteoComentarios[tema.id] ?? 0 })}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
