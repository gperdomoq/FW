

import { pedir } from "@/lib/api";
import type { ChatMessage, Conversation } from "@/lib/storage";

type MensajeApi = {
  id: number;
  rol: "user" | "assistant";
  texto: string;
  datos: unknown;
  createdAt: string;
};

type ConversacionApi = {
  id: number;
  createdAt: string;
  mensajes: MensajeApi[];
};

function aMensaje(m: MensajeApi): ChatMessage {
  return { id: String(m.id), role: m.rol, text: m.texto };
}

function aConversacion(c: ConversacionApi): Conversation {
  return {
    id: String(c.id),
    createdAt: c.createdAt,
    messages: c.mensajes.map(aMensaje),
  };
}

export async function listarConversaciones(): Promise<Conversation[]> {
  const lista = await pedir<ConversacionApi[]>("/asistente/conversaciones");
  return lista.map(aConversacion);
}

export async function crearConversacion(): Promise<Conversation> {
  return aConversacion(
    await pedir<ConversacionApi>("/asistente/conversaciones", { method: "POST" }),
  );
}

export async function enviarMensaje(
  conversacionId: string,
  texto: string,
  idioma: "es" | "en",
): Promise<{ usuario: ChatMessage; asistente: ChatMessage }> {
  const respuesta = await pedir<{ usuario: MensajeApi; asistente: MensajeApi }>(
    `/asistente/conversaciones/${conversacionId}/mensajes`,
    { method: "POST", body: JSON.stringify({ texto, idioma }) },
  );
  return {
    usuario: aMensaje(respuesta.usuario),
    asistente: aMensaje(respuesta.asistente),
  };
}