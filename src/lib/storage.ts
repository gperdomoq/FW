import { comentariosForoSeed, temasForoSeed } from "@/data/foro";

export type User = {
  id: string;
  name: string;
  email: string;
  password: string; // Simulado: en un backend real esto NUNCA se guarda así.
  university?: string;
  bio?: string;
};

export type Preferences = {
  transporte: number;
  precio: number;
  seguridad: number;
  calidadAire: number;
  restaurantesOcio: number;
  serviciosEsenciales: number;
};

export const DEFAULT_PREFERENCES: Preferences = {
  transporte: 3,
  precio: 3,
  seguridad: 3,
  calidadAire: 3,
  restaurantesOcio: 3,
  serviciosEsenciales: 3,
};

export type HistoryType =
  | "busqueda"
  | "zona"
  | "analisis"
  | "comparacion"
  | "apartamento"
  | "asistente";

export type HistoryEntry = {
  id: string;
  type: HistoryType;
  label: string;
  createdAt: string; // ISO date
  href?: string; // ruta a la que lleva la entrada (zona, apartamento, etc.)
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

export type Conversation = {
  id: string;
  createdAt: string;
  messages: ChatMessage[];
};

export type Apartamento = {
  zonaId?: string;
  imagen?: string;
  id: string;
  ownerId: string;
  nombre: string;
  localidad: string;
  direccion: string;
  lat?: number;
  lng?: number;
  precio: number;
  habitaciones: number;
  area: number;
  descripcion: string;
};

export type Opinion = {
  id: string;
  apartamentoId: string;
  userId: string;
  nombre: string;
  puntaje: number;
  comentario: string;
};

export type ZonaOpinion = Omit<Opinion, "apartamentoId"> & { zonaId: string };

// Indicador que una alerta vigila y hacia dónde se compara 
export type IndicadorAlerta =
  | "precioPromedio"
  | "transporte"
  | "contaminacion"
  | "servicios"
  | "distanciaUniversidad"
  | "seguridad"
  | "ocio";

export type CondicionAlerta = "mayorQue" | "menorQue";

export type Alerta = {
  id: string;
  userId: string;
  zonaId: string;
  indicador: IndicadorAlerta;
  condicion: CondicionAlerta;
  umbral: number;
  activa: boolean;
  createdAt: string;
  ultimaRevision?: string;
  ultimoValorRevisado?: number; 
  ultimoDisparo?: string; 
};

export type NuevaAlerta = Pick<Alerta, "userId" | "zonaId" | "indicador" | "condicion" | "umbral">;

// Una notificación siempre queda asociada a la alerta que la generó 
export type Notificacion = {
  id: string;
  userId: string;
  alertaId: string;
  zonaId: string;
  zonaNombre: string;
  indicador: IndicadorAlerta;
  condicion: CondicionAlerta;
  umbral: number;
  valor: number;
  leida: boolean;
  createdAt: string;
};

export type NuevaNotificacion = Omit<Notificacion, "id" | "leida" | "createdAt">;

// Preferencias de notificación 
export type PreferenciasNotificacion = {
  enPlataforma: boolean;
  correo: boolean;
};

export const DEFAULT_PREFERENCIAS_NOTIFICACION: PreferenciasNotificacion = {
  enPlataforma: true,
  correo: true,
};

// Correo simulado 
export type CorreoSimulado = {
  id: string;
  userId: string;
  asunto: string;
  cuerpo: string;
  enviadoEn: string;
};

export type NuevoCorreoSimulado = Omit<CorreoSimulado, "id" | "enviadoEn">;

export type TemaForo = {
  id: string;
  userId: string;
  autor: string; // nombre del usuario, guardado aparte por si borra la cuenta
  zonaId?: string; 
  zonaNombre?: string;
  titulo: string;
  contenido: string;
  createdAt: string;
};

export type NuevoTemaForo = Omit<TemaForo, "id" | "createdAt">;

export type ComentarioForo = {
  id: string;
  temaId: string;
  userId: string;
  autor: string;
  contenido: string;
  createdAt: string; 
};

export type NuevoComentarioForo = Omit<ComentarioForo, "id" | "createdAt">;

const KEYS = {
  users: "convive:users",
  apartamentos: "convive:apartamentos",
  opiniones: "convive:opiniones",
  opinionesZonas: "convive:opiniones:zonas",
  temasForo: "convive:foro:temas",
  comentariosForo: "convive:foro:comentarios",
  session: "convive:session",
  favoritos: (userId: string) => `convive:favoritos:${userId}`,
  preferences: (userId: string) => `convive:preferences:${userId}`,
  history: (userId: string) => `convive:history:${userId}`,
  conversations: (userId: string) => `convive:conversations:${userId}`,
  megustaZonas: (userId: string) => `convive:megusta:zonas:${userId}`,
  alertas: (userId: string) => `convive:alertas:${userId}`,
  notificaciones: (userId: string) => `convive:notificaciones:${userId}`,
  preferenciasNotificacion: (userId: string) => `convive:preferenciasNotificacion:${userId}`,
  correos: (userId: string) => `convive:correos:${userId}`,
};

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
  if ([KEYS.apartamentos, KEYS.opiniones, KEYS.opinionesZonas].includes(key)) window.dispatchEvent(new Event("convive:vivienda"));
}

function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// ---------- Usuarios / sesión ----------

export function getUsers(): User[] {
  return read<User[]>(KEYS.users, []);
}

export function findUserByEmail(email: string): User | undefined {
  return getUsers().find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export function createUser(data: {
  name: string;
  email: string;
  password: string;
}): User {
  const user: User = { id: newId(), ...data };
  const users = getUsers();
  users.push(user);
  write(KEYS.users, users);

  // Alertas de ejemplo 
  const alertaChapinero = crearAlerta({
    userId: user.id,
    zonaId: "1",
    indicador: "seguridad",
    condicion: "mayorQue",
    umbral: 50,
  });
  crearAlerta({ userId: user.id, zonaId: "2", indicador: "precioPromedio", condicion: "menorQue", umbral: 900000 });

  // Notificación de ejemplo 
  crearNotificacion({
    userId: user.id,
    alertaId: alertaChapinero.id,
    zonaId: "1",
    zonaNombre: "Chapinero",
    indicador: "seguridad",
    condicion: "mayorQue",
    umbral: 50,
    valor: 60,
  });
  actualizarAlerta(user.id, alertaChapinero.id, {
    ultimaRevision: new Date().toISOString(),
    ultimoValorRevisado: 60,
    ultimoDisparo: new Date().toISOString(),
  });

  return user;
}

export function updateUser(userId: string, changes: Partial<User>): User {
  const users = getUsers();
  const index = users.findIndex((u) => u.id === userId);
  if (index === -1) throw new Error("Usuario no encontrado");
  users[index] = { ...users[index], ...changes };
  write(KEYS.users, users);
  return users[index];
}

export function deleteUser(userId: string): void {
  const users = getUsers().filter((u) => u.id !== userId);
  write(KEYS.users, users);
  window.localStorage.removeItem(KEYS.favoritos(userId));
  window.localStorage.removeItem(KEYS.preferences(userId));
  window.localStorage.removeItem(KEYS.history(userId));
  window.localStorage.removeItem(KEYS.conversations(userId));
  write(KEYS.apartamentos, getApartamentos().filter((a) => a.ownerId !== userId));
  write(KEYS.opiniones, getOpiniones().filter((o) => o.userId !== userId));
  write(KEYS.opinionesZonas, getZonaOpiniones().filter((o) => o.userId !== userId));
  window.localStorage.removeItem(KEYS.megustaZonas(userId));
  window.localStorage.removeItem(KEYS.alertas(userId));
  window.localStorage.removeItem(KEYS.notificaciones(userId));
  window.localStorage.removeItem(KEYS.preferenciasNotificacion(userId));
  window.localStorage.removeItem(KEYS.correos(userId));
}

// ---------- Apartamentos y opiniones ----------

export function getApartamentos(): Apartamento[] {
  return read<Apartamento[]>(KEYS.apartamentos, [
    { id: "demo-1", ownerId: "demo", nombre: "Apartamento en Chapinero", localidad: "Chapinero", direccion: "Sector Calle 45 con Carrera 7, Bogotá", lat: 4.628, lng: -74.067, precio: 1800000, habitaciones: 2, area: 55, descripcion: "Cerca de comercios y transporte público. Publicación de ejemplo." },
    { id: "demo-2", ownerId: "demo", nombre: "Apartamento junto a un parque", localidad: "Teusaquillo", direccion: "Sector Calle 53 con Carrera 24, Bogotá", lat: 4.641, lng: -74.077, precio: 1500000, habitaciones: 2, area: 62, descripcion: "Sector tranquilo con parques y ciclorrutas. Publicación de ejemplo." },
    { id: "demo-3", ownerId: "demo", nombre: "Estudio en el centro", localidad: "La Candelaria", direccion: "Sector Calle 12 con Carrera 2, Bogotá", lat: 4.597, lng: -74.069, precio: 1100000, habitaciones: 1, area: 38, descripcion: "Cerca de museos, comercios y transporte. Publicación de ejemplo." },
    { id: "demo-4", ownerId: "demo", zonaId: "4", nombre: "Apartamento en Usaquén", localidad: "Usaquén", direccion: "Sector Calle 119 con Carrera 7, Bogotá", lat: 4.695, lng: -74.03, precio: 2300000, habitaciones: 3, area: 84, descripcion: "Publicación ficticia en un sector residencial. Ubicación aproximada de ejemplo." },
    { id: "demo-5", ownerId: "demo", zonaId: "5", nombre: "Apartamento en Suba", localidad: "Suba", direccion: "Sector Avenida Suba con Calle 145, Bogotá", lat: 4.741, lng: -74.084, precio: 1250000, habitaciones: 2, area: 58, descripcion: "Publicación ficticia con dos habitaciones y espacio para trabajar en casa." },
    { id: "demo-6", ownerId: "demo", zonaId: "6", nombre: "Apartamento en Santa Fe", localidad: "Santa Fe", direccion: "Sector Calle 26 con Carrera 5, Bogotá", lat: 4.605, lng: -74.065, precio: 1050000, habitaciones: 1, area: 42, descripcion: "Publicación ficticia con sala y una habitación en un sector central." },
    { id: "demo-7", ownerId: "demo", zonaId: "7", nombre: "Apartamento en San Cristóbal", localidad: "San Cristóbal", direccion: "Sector Avenida Primero de Mayo con Carrera 10, Bogotá", lat: 4.56, lng: -74.085, precio: 850000, habitaciones: 2, area: 50, descripcion: "Publicación ficticia con dos habitaciones y cocina independiente." },
    { id: "demo-8", ownerId: "demo", zonaId: "8", nombre: "Apartamento en Usme", localidad: "Usme", direccion: "Sector Avenida Caracas con Calle 80 Sur, Bogotá", lat: 4.5, lng: -74.11, precio: 720000, habitaciones: 2, area: 48, descripcion: "Publicación ficticia con sala comedor y dos habitaciones." },
    { id: "demo-9", ownerId: "demo", zonaId: "9", nombre: "Apartamento en Tunjuelito", localidad: "Tunjuelito", direccion: "Sector Calle 48 Sur con Carrera 24, Bogotá", lat: 4.575, lng: -74.135, precio: 800000, habitaciones: 2, area: 52, descripcion: "Publicación ficticia con una distribución compacta y zona de lavado." },
    { id: "demo-10", ownerId: "demo", zonaId: "10", nombre: "Apartamento en Bosa", localidad: "Bosa", direccion: "Sector Calle 63 Sur con Carrera 80, Bogotá", lat: 4.618, lng: -74.19, precio: 950000, habitaciones: 3, area: 65, descripcion: "Publicación ficticia con tres habitaciones y espacio familiar." },
    { id: "demo-11", ownerId: "demo", zonaId: "11", nombre: "Apartamento en Kennedy", localidad: "Kennedy", direccion: "Sector Avenida Primero de Mayo con Carrera 78, Bogotá", lat: 4.63, lng: -74.155, precio: 1100000, habitaciones: 3, area: 70, descripcion: "Publicación ficticia con tres habitaciones y sala comedor." },
    { id: "demo-12", ownerId: "demo", zonaId: "12", nombre: "Apartamento en Fontibón", localidad: "Fontibón", direccion: "Sector Calle 17 con Carrera 100, Bogotá", lat: 4.67, lng: -74.145, precio: 1350000, habitaciones: 2, area: 61, descripcion: "Publicación ficticia con dos habitaciones y zona de estudio." },
    { id: "demo-13", ownerId: "demo", zonaId: "13", nombre: "Apartamento en Engativá", localidad: "Engativá", direccion: "Sector Calle 72 con Carrera 86, Bogotá", lat: 4.705, lng: -74.11, precio: 1200000, habitaciones: 2, area: 57, descripcion: "Publicación ficticia con sala iluminada y cocina independiente." },
    { id: "demo-14", ownerId: "demo", zonaId: "14", nombre: "Apartamento en Barrios Unidos", localidad: "Barrios Unidos", direccion: "Sector Calle 72 con Carrera 24, Bogotá", lat: 4.67, lng: -74.075, precio: 1450000, habitaciones: 2, area: 64, descripcion: "Publicación ficticia con dos habitaciones y espacio para escritorio." },
    { id: "demo-15", ownerId: "demo", zonaId: "15", nombre: "Apartamento en Los Mártires", localidad: "Los Mártires", direccion: "Sector Calle 13 con Carrera 19, Bogotá", lat: 4.605, lng: -74.09, precio: 980000, habitaciones: 1, area: 40, descripcion: "Publicación ficticia de un apartamento compacto en un sector central." },
    { id: "demo-16", ownerId: "demo", zonaId: "16", nombre: "Apartamento en Antonio Nariño", localidad: "Antonio Nariño", direccion: "Sector Calle 17 Sur con Carrera 24, Bogotá", lat: 4.59, lng: -74.1, precio: 1150000, habitaciones: 2, area: 55, descripcion: "Publicación ficticia con dos habitaciones y sala comedor." },
    { id: "demo-17", ownerId: "demo", zonaId: "17", nombre: "Apartamento en Puente Aranda", localidad: "Puente Aranda", direccion: "Sector Calle 3 con Carrera 50, Bogotá", lat: 4.615, lng: -74.115, precio: 1080000, habitaciones: 2, area: 56, descripcion: "Publicación ficticia con cocina independiente y zona de lavado." },
    { id: "demo-18", ownerId: "demo", zonaId: "18", nombre: "Apartamento en Rafael Uribe Uribe", localidad: "Rafael Uribe Uribe", direccion: "Sector Calle 27 Sur con Carrera 10, Bogotá", lat: 4.575, lng: -74.115, precio: 780000, habitaciones: 2, area: 47, descripcion: "Publicación ficticia con dos habitaciones y una distribución sencilla." },
    { id: "demo-19", ownerId: "demo", zonaId: "19", nombre: "Apartamento en Ciudad Bolívar", localidad: "Ciudad Bolívar", direccion: "Sector Calle 70 Sur con Carrera 18, Bogotá", lat: 4.55, lng: -74.15, precio: 650000, habitaciones: 2, area: 45, descripcion: "Publicación ficticia con dos habitaciones. El punto del mapa es aproximado." },
    { id: "demo-20", ownerId: "demo", zonaId: "20", nombre: "Apartamento en Sumapaz", localidad: "Sumapaz", direccion: "Sector rural de San Juan de Sumapaz, Bogotá", lat: 4.15, lng: -74.25, precio: 550000, habitaciones: 1, area: 43, descripcion: "Publicación ficticia para probar la zona rural de Sumapaz; no corresponde a una oferta real." },
  ]);
}

export function saveApartamento(data: Omit<Apartamento, "id"> & { id?: string }): Apartamento {
  const apartamentos = getApartamentos();
  const index = apartamentos.findIndex((a) => a.id === data.id);
  if (index !== -1 && apartamentos[index].ownerId !== data.ownerId) throw new Error("Sin permiso");
  const apartamento: Apartamento = { ...data, id: data.id ?? newId() };
  if (index === -1) apartamentos.push(apartamento);
  else apartamentos[index] = apartamento;
  write(KEYS.apartamentos, apartamentos);
  return apartamento;
}

export function deleteApartamento(id: string, userId: string): void {
  if (getApartamentos().find((a) => a.id === id)?.ownerId !== userId) throw new Error("Sin permiso");
  write(KEYS.apartamentos, getApartamentos().filter((a) => a.id !== id));
  write(KEYS.opiniones, getOpiniones().filter((o) => o.apartamentoId !== id));
}

export function getOpiniones(): Opinion[] {
  const sample: Opinion[] = [
    { id: "demo-op-1", apartamentoId: "demo-1", userId: "demo-op-1", nombre: "Opinión de ejemplo", puntaje: 4, comentario: "Ejemplo: buena ubicación y transporte cercano." },
    { id: "demo-op-2", apartamentoId: "demo-2", userId: "demo-op-2", nombre: "Opinión de ejemplo", puntaje: 5, comentario: "Ejemplo: zona tranquila y con parques." },
    { id: "demo-op-3", apartamentoId: "demo-3", userId: "demo-op-3", nombre: "Opinión de ejemplo", puntaje: 3, comentario: "Ejemplo: bien ubicado para vivir en el centro." },
  ];
  const saved = read<Opinion[]>(KEYS.opiniones, []);
  return [...sample.filter((o) => !saved.some((s) => s.id === o.id)), ...saved];
}

export function saveOpinion(data: Omit<Opinion, "id">): void {
  if (!getApartamentos().some((a) => a.id === data.apartamentoId)) throw new Error("Apartamento no encontrado");
  const opiniones = getOpiniones().filter((o) => !(o.userId === data.userId && o.apartamentoId === data.apartamentoId));
  opiniones.push({ ...data, id: newId() });
  write(KEYS.opiniones, opiniones);
}

export function deleteOpinion(apartamentoId: string, userId: string): void {
  write(KEYS.opiniones, getOpiniones().filter((o) => !(o.apartamentoId === apartamentoId && o.userId === userId)));
}

export function getZonaOpiniones(): ZonaOpinion[] {
  return read<ZonaOpinion[]>(KEYS.opinionesZonas, []);
}

export function saveZonaOpinion(data: Omit<ZonaOpinion, "id">): void {
  const opiniones = getZonaOpiniones().filter((o) => !(o.userId === data.userId && o.zonaId === data.zonaId));
  opiniones.push({ ...data, id: newId() });
  write(KEYS.opinionesZonas, opiniones);
}

export function deleteZonaOpinion(zonaId: string, userId: string): void {
  write(KEYS.opinionesZonas, getZonaOpiniones().filter((o) => !(o.zonaId === zonaId && o.userId === userId)));
}

export function getSessionUserId(): string | null {
  return read<string | null>(KEYS.session, null);
}

export function setSessionUserId(userId: string | null): void {
  write(KEYS.session, userId);
}

// ---------- Preferencias ----------

export function getPreferences(userId: string): Preferences | null {
  return read<Preferences | null>(KEYS.preferences(userId), null);
}

export function savePreferences(
  userId: string,
  prefs: Preferences,
): Preferences {
  write(KEYS.preferences(userId), prefs);
  return prefs;
}

export function resetPreferences(userId: string): Preferences {
  write(KEYS.preferences(userId), DEFAULT_PREFERENCES);
  return DEFAULT_PREFERENCES;
}

// ---------- Historial ----------

export function getHistory(userId: string): HistoryEntry[] {
  return read<HistoryEntry[]>(KEYS.history(userId), []).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export function addHistoryEntry(
  userId: string,
  entry: { type: HistoryType; label: string; href?: string },
): HistoryEntry {
  const full: HistoryEntry = {
    id: newId(),
    createdAt: new Date().toISOString(),
    ...entry,
  };
  const history = read<HistoryEntry[]>(KEYS.history(userId), []);
  history.push(full);
  write(KEYS.history(userId), history);
  return full;
}

export function removeHistoryEntry(userId: string, entryId: string): void {
  const history = read<HistoryEntry[]>(KEYS.history(userId), []).filter(
    (e) => e.id !== entryId,
  );
  write(KEYS.history(userId), history);
}

export function clearHistory(userId: string): void {
  write(KEYS.history(userId), []);
}

// ---------- Conversaciones con el asistente ----------

export function getConversations(userId: string): Conversation[] {
  return read<Conversation[]>(KEYS.conversations(userId), []).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export function createConversation(userId: string): Conversation {
  const conv: Conversation = {
    id: newId(),
    createdAt: new Date().toISOString(),
    messages: [],
  };
  const conversations = read<Conversation[]>(KEYS.conversations(userId), []);
  conversations.push(conv);
  write(KEYS.conversations(userId), conversations);
  return conv;
}

export function appendMessage(
  userId: string,
  conversationId: string,
  message: Omit<ChatMessage, "id">,
): Conversation {
  const conversations = read<Conversation[]>(KEYS.conversations(userId), []);
  const conv = conversations.find((c) => c.id === conversationId);
  if (!conv) throw new Error("Conversación no encontrada");
  conv.messages.push({ id: newId(), ...message });
  write(KEYS.conversations(userId), conversations);
  return conv;
}

// ---------- Apartamentos guardados por usuario ----------
export function getFavoritos(userId: string): string[] {
  const existing = new Set(getApartamentos().map((a) => a.id));
  return read<string[]>(KEYS.favoritos(userId), []).filter((id) => existing.has(id));
}

export function toggleFavorito(userId: string, apartamentoId: string): void {
  if (!getApartamentos().some((a) => a.id === apartamentoId)) return;
  const saved = getFavoritos(userId);
  write(KEYS.favoritos(userId), saved.includes(apartamentoId)
    ? saved.filter((id) => id !== apartamentoId) : [...saved, apartamentoId]);
  window.dispatchEvent(new Event("convive:favoritos"));
}

// ---------- Alertas ----------

export function getAlertas(userId: string): Alerta[] {
  return read<Alerta[]>(KEYS.alertas(userId), []).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export function getAlerta(userId: string, id: string): Alerta | undefined {
  return getAlertas(userId).find((a) => a.id === id);
}

export function crearAlerta(data: NuevaAlerta): Alerta {
  const alerta: Alerta = {
    ...data,
    id: newId(),
    activa: true,
    createdAt: new Date().toISOString(),
  };
  const alertas = read<Alerta[]>(KEYS.alertas(data.userId), []);
  alertas.push(alerta);
  write(KEYS.alertas(data.userId), alertas);
  return alerta;
}

export function actualizarAlerta(
  userId: string,
  id: string,
  cambios: Partial<Omit<Alerta, "id" | "userId">>,
): Alerta {
  const alertas = read<Alerta[]>(KEYS.alertas(userId), []);
  const index = alertas.findIndex((a) => a.id === id);
  if (index === -1) throw new Error("noExiste");
  alertas[index] = { ...alertas[index], ...cambios };
  write(KEYS.alertas(userId), alertas);
  return alertas[index];
}

export function eliminarAlerta(userId: string, id: string): void {
  write(KEYS.alertas(userId), read<Alerta[]>(KEYS.alertas(userId), []).filter((a) => a.id !== id));
}

// ---------- Notificaciones ----------

export function getNotificaciones(userId: string): Notificacion[] {
  return read<Notificacion[]>(KEYS.notificaciones(userId), []).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export function contarNotificacionesSinLeer(userId: string): number {
  return getNotificaciones(userId).filter((n) => !n.leida).length;
}

export function crearNotificacion(data: NuevaNotificacion): Notificacion {
  const notificacion: Notificacion = {
    ...data,
    id: newId(),
    leida: false,
    createdAt: new Date().toISOString(),
  };
  const notificaciones = read<Notificacion[]>(KEYS.notificaciones(data.userId), []);
  notificaciones.push(notificacion);
  write(KEYS.notificaciones(data.userId), notificaciones);
  window.dispatchEvent(new Event("convive:notificaciones"));
  return notificacion;
}

export function marcarNotificacionLeida(userId: string, id: string): void {
  const notificaciones = read<Notificacion[]>(KEYS.notificaciones(userId), []);
  const index = notificaciones.findIndex((n) => n.id === id);
  if (index === -1) return;
  notificaciones[index] = { ...notificaciones[index], leida: true };
  write(KEYS.notificaciones(userId), notificaciones);
  window.dispatchEvent(new Event("convive:notificaciones"));
}

export function marcarTodasLasNotificacionesLeidas(userId: string): void {
  const notificaciones = read<Notificacion[]>(KEYS.notificaciones(userId), []).map((n) => ({
    ...n,
    leida: true,
  }));
  write(KEYS.notificaciones(userId), notificaciones);
  window.dispatchEvent(new Event("convive:notificaciones"));
}

export function eliminarNotificacion(userId: string, id: string): void {
  write(
    KEYS.notificaciones(userId),
    read<Notificacion[]>(KEYS.notificaciones(userId), []).filter((n) => n.id !== id),
  );
  window.dispatchEvent(new Event("convive:notificaciones"));
}

// ---------- Preferencias de notificación ----------

export function getPreferenciasNotificacion(userId: string): PreferenciasNotificacion {
  return read<PreferenciasNotificacion>(KEYS.preferenciasNotificacion(userId), DEFAULT_PREFERENCIAS_NOTIFICACION);
}

export function guardarPreferenciasNotificacion(
  userId: string,
  prefs: PreferenciasNotificacion,
): PreferenciasNotificacion {
  write(KEYS.preferenciasNotificacion(userId), prefs);
  window.dispatchEvent(new Event("convive:preferenciasNotificacion"));
  return prefs;
}

// ---------- Correo simulado ----------

export function getCorreosSimulados(userId: string): CorreoSimulado[] {
  return read<CorreoSimulado[]>(KEYS.correos(userId), []).sort((a, b) =>
    b.enviadoEn.localeCompare(a.enviadoEn),
  );
}

export function registrarCorreoSimulado(data: NuevoCorreoSimulado): CorreoSimulado {
  const correo: CorreoSimulado = { ...data, id: newId(), enviadoEn: new Date().toISOString() };
  write(KEYS.correos(data.userId), [...read<CorreoSimulado[]>(KEYS.correos(data.userId), []), correo]);
  window.dispatchEvent(new Event("convive:correos"));
  return correo;
}

// ---------- Foro / comunidad ----------

export function getTemasForo(): TemaForo[] {
  const guardados = read<TemaForo[] | null>(KEYS.temasForo, null);
  const temas = guardados ?? temasForoSeed;
  return [...temas].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getTemaForo(id: string): TemaForo | undefined {
  return getTemasForo().find((t) => t.id === id);
}

export function crearTemaForo(data: NuevoTemaForo): TemaForo {
  const tema: TemaForo = { ...data, id: newId(), createdAt: new Date().toISOString() };
  write(KEYS.temasForo, [...getTemasForo(), tema]);
  window.dispatchEvent(new Event("convive:foro"));
  return tema;
}

export function eliminarTemaForo(id: string, userId: string): void {
  const tema = getTemasForo().find((t) => t.id === id);
  if (!tema) return;
  if (tema.userId !== userId) throw new Error("sinPermiso");
  write(KEYS.temasForo, getTemasForo().filter((t) => t.id !== id));
  // se borran también sus comentarios, para no dejar huérfanos
  const comentariosActuales = read<ComentarioForo[] | null>(KEYS.comentariosForo, null) ?? comentariosForoSeed;
  write(KEYS.comentariosForo, comentariosActuales.filter((c) => c.temaId !== id));
  window.dispatchEvent(new Event("convive:foro"));
  window.dispatchEvent(new Event("convive:comentariosForo"));
}

// más antiguos primero: se leen como una conversación
export function getComentariosForo(temaId: string): ComentarioForo[] {
  const guardados = read<ComentarioForo[] | null>(KEYS.comentariosForo, null);
  const comentarios = guardados ?? comentariosForoSeed;
  return comentarios.filter((c) => c.temaId === temaId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function crearComentarioForo(data: NuevoComentarioForo): ComentarioForo {
  if (!getTemasForo().some((t) => t.id === data.temaId)) throw new Error("temaNoExiste");
  const comentario: ComentarioForo = { ...data, id: newId(), createdAt: new Date().toISOString() };
  const actuales =
    read<ComentarioForo[] | null>(KEYS.comentariosForo, null) ?? comentariosForoSeed;
  write(KEYS.comentariosForo, [...actuales, comentario]);
  window.dispatchEvent(new Event("convive:comentariosForo"));
  return comentario;
}

export function eliminarComentarioForo(id: string, userId: string): void {
  const actuales =
    read<ComentarioForo[] | null>(KEYS.comentariosForo, null) ?? comentariosForoSeed;
  const comentario = actuales.find((c) => c.id === id);
  if (!comentario) return;
  if (comentario.userId !== userId) throw new Error("sinPermiso");
  write(KEYS.comentariosForo, actuales.filter((c) => c.id !== id));
  window.dispatchEvent(new Event("convive:comentariosForo"));
}
