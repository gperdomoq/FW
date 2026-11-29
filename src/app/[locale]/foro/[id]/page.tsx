"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import { crearComentario, eliminarComentario, eliminarTema } from "@/services/foro";
import { useTemaForo } from "@/hooks/useTemaForo";
import { useComentariosForo } from "@/hooks/useComentariosForo";
import { ConfirmarDialogo } from "@/components/ConfirmarDialogo";

export default function TemaForoPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Foro");
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { comentarios } = useComentariosForo(id);

  const { tema, loading } = useTemaForo(id);
  const [contenido, setContenido] = useState("");
  // true si el back no pudo publicar o borrar
  const [errorAccion, setErrorAccion] = useState(false);
  const [eliminarTemaAbierto, setEliminarTemaAbierto] = useState(false);
  const [comentarioAEliminar, setComentarioAEliminar] = useState<string | null>(null);

  if (loading) {
    return <p role="status" className="px-8 py-10">{t("cargando")}</p>;
  }

  if (!tema) {
    return (
      <p className="px-8 py-10">
        {t("noExiste")}{" "}
        <Link href={`/${locale}/foro`} className="underline">{t("volver")}</Link>
      </p>
    );
  }

  async function comentar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || !contenido.trim()) return;
    setErrorAccion(false);
    try {
      await crearComentario(id, contenido.trim());
      setContenido("");
    } catch {
      setErrorAccion(true);
    }
  }

  async function confirmarEliminarTema() {
    if (!user) return;
    setEliminarTemaAbierto(false);
    setErrorAccion(false);
    try {
      await eliminarTema(id);
      router.push(`/${locale}/foro`);
    } catch {
      setErrorAccion(true);
    }
  }

  async function confirmarEliminarComentario() {
    if (!user || !comentarioAEliminar) return;
    const comentarioId = comentarioAEliminar;
    setComentarioAEliminar(null);
    setErrorAccion(false);
    try {
      await eliminarComentario(comentarioId);
    } catch {
      setErrorAccion(true);
    }
  }

  const dateFormatter = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <article className="mx-auto max-w-2xl px-8 py-10">
      <Link href={`/${locale}/foro`} className="hover:underline">
        ← {t("volver")}
      </Link>

      <h1 className="mt-4 text-3xl font-bold text-brown">{tema.titulo}</h1>
      <p className="mt-1 text-sm text-brown/60">
        {tema.zonaNombre ? (
          <>
            {t("sobreZona", { zona: tema.zonaNombre })}
            {" · "}
          </>
        ) : (
          <>{t("temaGeneral")} · </>
        )}
        {t("publicadoPor", { autor: tema.autor })}
        {" · "}
        {dateFormatter.format(new Date(tema.createdAt))}
      </p>
      <p className="mt-4 whitespace-pre-line text-brown">{tema.contenido}</p>

      {tema.zonaId && (
        <Link href={`/${locale}/zonas/${tema.zonaId}`} className="mt-2 inline-block text-sm text-forest underline">
          {tema.zonaNombre}
        </Link>
      )}

      {user?.id === tema.userId && (
        <button
          type="button"
          onClick={() => setEliminarTemaAbierto(true)}
          className="mt-4 block text-sm text-red-700 hover:underline"
          data-cy="btn-eliminar-tema"
        >
          {t("eliminarTema")}
        </button>
      )}

      {errorAccion && (
        <p role="alert" className="mt-4 text-red-700" data-cy="error-accion-foro">
          {t("errorAccion")}
        </p>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-semibold text-brown">
          {t("comentarios", { count: comentarios.length })}
        </h2>

        {user ? (
          <form onSubmit={comentar} className="mt-4">
            <label htmlFor="nuevo-comentario" className="sr-only">{t("nuevoComentario")}</label>
            <textarea
              id="nuevo-comentario"
              required
              placeholder={t("nuevoComentario")}
              value={contenido}
              onChange={(e) => setContenido(e.target.value)}
              className="w-full rounded-lg border border-tan p-3"
              rows={3}
              data-cy="input-nuevo-comentario"
            />
            <button type="submit" className="mt-3 rounded-lg bg-forest px-4 py-2 font-semibold text-cream" data-cy="submit-comentario">
              {t("publicarComentario")}
            </button>
          </form>
        ) : (
          <p className="mt-3">
            {t("necesitaLoginComentar")}{" "}
            <Link href={`/${locale}/login`} className="underline">{t("irLogin")}</Link>
          </p>
        )}

        {comentarios.length === 0 ? (
          <p className="mt-6 text-brown/60" data-cy="comentarios-vacio">{t("sinComentariosAun")}</p>
        ) : (
          <ul className="mt-6 space-y-4">
            {comentarios.map((c) => (
              <li key={c.id} className="border-t border-tan pt-3" data-cy="item-comentario">
                <p className="font-semibold text-brown">
                  {c.autor}
                  <span className="ml-2 text-xs font-normal text-brown/40">
                    {dateFormatter.format(new Date(c.createdAt))}
                  </span>
                </p>
                <p className="mt-1 whitespace-pre-line text-brown/90">{c.contenido}</p>
                {user?.id === c.userId && (
                  <button
                    type="button"
                    onClick={() => setComentarioAEliminar(c.id)}
                    className="mt-1 text-sm text-red-700 hover:underline"
                    data-cy="btn-eliminar-comentario"
                  >
                    {t("eliminarComentario")}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmarDialogo
        open={eliminarTemaAbierto}
        titleId="confirm-delete-tema-title"
        title={t("confirmarEliminarTemaTitulo")}
        body={t("confirmarEliminarTemaTexto")}
        confirmLabel={t("eliminarTema")}
        onCancel={() => setEliminarTemaAbierto(false)}
        onConfirm={confirmarEliminarTema}
      />
      <ConfirmarDialogo
        open={comentarioAEliminar !== null}
        titleId="confirm-delete-comentario-title"
        title={t("confirmarEliminarComentarioTitulo")}
        body={t("confirmarEliminarComentarioTexto")}
        confirmLabel={t("eliminarComentario")}
        onCancel={() => setComentarioAEliminar(null)}
        onConfirm={confirmarEliminarComentario}
      />
    </article>
  );
}
