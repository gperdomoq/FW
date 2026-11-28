"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import { recomendar, type RespuestaAsistente } from "@/lib/asistente";
import {
  
  appendMessage,
  createConversation,
  DEFAULT_PREFERENCES,
  getApartamentos,
  getConversations,
  type ChatMessage,
  type Conversation,
} from "@/lib/storage";
import { getZonas } from "@/services/zonas";
import { obtenerPreferencias } from "@/services/preferencias";
import { registrarEntrada } from "@/services/historial";

export default function AsistenteChat() {
  const t = useTranslations("Asistente");
  const locale = useLocale();
  const { user, loading } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!user) return;
    Promise.resolve().then(() => {
      const loaded = getConversations(user.id);
      setConversations(loaded);
      setActiveId(loaded[0]?.id ?? null);
    });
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

  const precio = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  });

  // Convierte la recomendación en el texto que muestra el asistente
  function redactarRespuesta(respuesta: RespuestaAsistente): string {
    if (respuesta.tipo === "aclarar") return t("clarify");
    if (respuesta.tipo === "sinZonas") return t("sinZonas");

    const lineas: string[] = [];
    if (respuesta.fueraDePresupuesto) lineas.push(t("sinPresupuesto"));
    lineas.push(
      `${t("resultsIntro")} ${respuesta.zonas
        .map((z) => `${z.nombre} (${z.total}% ${t("matchLabel")})`)
        .join(", ")}.`,
    );
    for (const zona of respuesta.zonas) {
      if (zona.apartamentos.length === 0) {
        lineas.push(`• ${zona.nombre}: ${t("sinApartamentos")}.`);
        continue;
      }
      const aptos = zona.apartamentos
        .map((a) => `${a.nombre} — ${precio.format(a.precio)}, ${t("habitaciones", { n: a.habitaciones })}`)
        .join("; ");
      lineas.push(`• ${t("apartamentosEn", { zona: zona.nombre })} ${aptos}.`);
    }
    return lineas.join("\n");
  }

  function handleNewConversation() {
    const conv = createConversation(user!.id);
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;

    let conversationId = activeId;
    if (!conversationId) {
      const conv = createConversation(user!.id);
      setConversations((prev) => [conv, ...prev]);
      conversationId = conv.id;
      setActiveId(conv.id);
    }

    const userText = input.trim();
    const userMessage: ChatMessage = { id: `${Date.now()}-u`, role: "user", text: userText };
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId ? { ...c, messages: [...c.messages, userMessage] } : c,
      ),
    );
    appendMessage(user!.id, conversationId, { role: "user", text: userText });
    setInput("");
    setSending(true);

    // Respuesta simulada (Bono IA): interacción real + estado de carga,
    // sin conexión a un modelo de IA todavía. Eso llega en el Ciclo 2.
    await new Promise((resolve) => setTimeout(resolve, 900));

    // Se leen las zonas y apartamentos ACTUALES en el momento de responder,
    // así se tienen en cuenta las zonas creadas/editadas y los apartamentos publicados.
    let replyText: string;
    try {
      const zonasActuales = await getZonas();
      const apartamentosActuales = getApartamentos();
      // mensajes previos del usuario en esta conversación, para poder refinar (HU14)
      const previos = (conversations.find((c) => c.id === conversationId)?.messages ?? [])
        .filter((m) => m.role === "user")
        .map((m) => m.text);
      const respuesta = recomendar(
        [...previos, userText],
        zonasActuales,
        apartamentosActuales,
        await obtenerPreferencias().catch(() => DEFAULT_PREFERENCES),
      );
      replyText = redactarRespuesta(respuesta);
    } catch {
      replyText = t("sinZonas");
    }

    const assistantMessage: ChatMessage = {
      id: `${Date.now()}-a`,
      role: "assistant",
      text: replyText,
    };
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId ? { ...c, messages: [...c.messages, assistantMessage] } : c,
      ),
    );
    appendMessage(user!.id, conversationId, { role: "assistant", text: replyText });
        // se espera a que quede en el historial antes de quitar el "cargando"
    await registrarEntrada({
      type: "asistente",
      label: userText.length > 60 ? `${userText.slice(0, 57)}…` : userText,
      href: `/${locale}/asistente`,
    });
    setSending(false);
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
        {conversations.length === 0 ? (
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
