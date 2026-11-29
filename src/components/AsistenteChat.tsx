"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import type { ChatMessage, Conversation } from "@/lib/storage";
import {
  crearConversacion,
  enviarMensaje,
  listarConversaciones,
} from "@/services/asistente";

export default function AsistenteChat() {
  const t = useTranslations("Asistente");
  const locale = useLocale();
  const { user, loading } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  // false hasta que el back respond
  const [cargado, setCargado] = useState(false);
  // true si el back falló al cargar, crear o enviar
  const [fallo, setFallo] = useState(false);

  // HU15
  useEffect(() => {
    if (!user) return;
    let activo = true;
    listarConversaciones()
      .then((lista) => {
        if (!activo) return;
        setConversations((prev) => [
          ...prev,
          ...lista.filter((c) => !prev.some((p) => p.id === c.id)),
        ]);
        setActiveId((actual) => actual ?? lista[0]?.id ?? null);
        setCargado(true);
      })
      .catch(() => {
        if (!activo) return;
        setFallo(true);
        setCargado(true);
      });
    return () => {
      activo = false;
    };
  }, [user]);

  if (loading) return null;

  if (!user) {
    return (
      <p className="px-8 py-10">
        {t("needLogin")}{" "}
        <Link href={`/${locale}/login`} className="underline">
          {t("goLogin")}
        </Link>
      </p>
    );
  }

  const active = conversations.find((c) => c.id === activeId) ?? null;

  async function handleNewConversation() {
    setFallo(false);
    try {
      const conv = await crearConversacion();
      setConversations((prev) => [conv, ...prev]);
      setActiveId(conv.id);
    } catch {
      setFallo(true);
    }
  }

  // HU13 y HU14
  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const userText = input.trim();
    if (!userText || sending) return;

    setFallo(false);
    setInput("");
    setSending(true);

    // el mensaje se ve de una vez; cuando llega la respuesta se cambia por el real
    const provisional: ChatMessage = { id: `tmp-${Date.now()}`, role: "user", text: userText };
    let conversationId = activeId;

    try {
      if (!conversationId) {
        const conv = await crearConversacion();
        setConversations((prev) => [conv, ...prev]);
        setActiveId(conv.id);
        conversationId = conv.id;
      }
      const id = conversationId;
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, messages: [...c.messages, provisional] } : c)),
      );

      const { usuario, asistente } = await enviarMensaje(
        id,
        userText,
        locale === "en" ? "en" : "es",
      );
      setConversations((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                messages: [...c.messages.filter((m) => m.id !== provisional.id), usuario, asistente],
              }
            : c,
        ),
      );
    } catch {
      // si el back falló, se quita el mensaje provisional y se devuelve el texto al campo
      if (conversationId) {
        const id = conversationId;
        setConversations((prev) =>
          prev.map((c) =>
            c.id === id ? { ...c, messages: c.messages.filter((m) => m.id !== provisional.id) } : c,
          ),
        );
      }
      setInput(userText);
      setFallo(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6 px-4 py-10 md:flex-row md:px-8">
      <aside className="shrink-0 md:w-56">
        <button
          type="button"
          data-cy="btn-nueva-conversacion"
          onClick={handleNewConversation}
          className="mb-4 w-full rounded-lg border border-forest px-3 py-2 text-sm font-medium text-forest hover:bg-paper-subtle"
        >
          + {t("newConversation")}
        </button>
        {cargado && conversations.length === 0 ? (
          <p className="text-xs text-brown/50" data-cy="asistente-sin-conversaciones">
            {t("emptyHistory")}
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {conversations.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  data-cy="item-conversacion"
                  onClick={() => setActiveId(c.id)}
                  aria-current={c.id === activeId ? "true" : undefined}
                  className={`block w-full truncate rounded px-2 py-1.5 text-left text-xs ${
                    c.id === activeId ? "bg-forest text-cream" : "text-brown/80 hover:bg-paper-subtle"
                  }`}
                >
                  {c.messages[0]?.text.slice(0, 24) || t("newConversation")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      <section className="flex flex-1 flex-col">
        <h1 className="text-5xl font-normal text-brown">{t("heading")}</h1>
        <p className="mt-1 text-sm text-espresso-muted">{t("subtitle")}</p>

        {fallo && (
          <p role="alert" data-cy="error-asistente" className="mt-4 text-sm text-red-700">
            {t("error")}
          </p>
        )}

        <div
          className="mt-4 flex-1 space-y-3 overflow-y-auto rounded-3xl border border-tan bg-paper-warm p-4"
          style={{ minHeight: "16rem", maxHeight: "24rem" }}
          data-cy="chat-mensajes"
        >
          {(active?.messages ?? []).map((m) => (
            <div
              key={m.id}
              className={`max-w-[85%] whitespace-pre-line rounded-lg px-3 py-2 text-sm ${
                m.role === "user" ? "ml-auto bg-forest text-cream" : "bg-tan/20 text-brown"
              }`}
            >
              {m.text}
            </div>
          ))}
          {sending && (
            <div className="max-w-[60%] rounded-lg bg-tan/20 px-3 py-2 text-sm text-brown/60" data-cy="asistente-cargando">
              {t("send")}…
            </div>
          )}
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {sending ? `${t("send")}…` : ""}
        </p>

        <form onSubmit={handleSend} className="mt-3 flex gap-2">
          <label htmlFor="asistente-input" className="sr-only">
            {t("placeholder")}
          </label>
          <input
            id="asistente-input"
            data-cy="input-asistente"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t("placeholder")}
            className="flex-1 rounded-lg border border-tan bg-cream px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-forest"
          />
          <button
            type="submit"
            data-cy="btn-enviar-mensaje"
            disabled={sending || !input.trim()}
            className="btn-primario px-5 py-2.5"
          >
            {t("send")}
          </button>
        </form>
      </section>
    </div>
  );
}