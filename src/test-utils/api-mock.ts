// API falsa para las pruebas. Responde las rutas del back con los datos de
// ejemplo, así las pruebas de componentes no salen a la red.
import { zonasMock } from "@/data/zonas";
import { distanciaKm } from "@/lib/distancia";
import {
  filtrarZonas,
  MINIMOS_VACIOS,
  FILTROS_INDICADOR,
  type FiltroIndicador,
} from "@/lib/busquedaZonas";
import * as store from "@/lib/storage";
import type { Zona } from "@/services/zonas";

// Las zonas viven en localStorage, igual que los usuarios y las preferencias,
// para que una prueba pueda sembrarlas y para que crear, editar y borrar se vean.
const CLAVE_ZONAS = "convive:zonas";

function leerZonasFalsas(): Zona[] {
  const guardadas = window.localStorage.getItem(CLAVE_ZONAS);
  return guardadas ? (JSON.parse(guardadas) as Zona[]) : [...zonasMock];
}

function guardarZonasFalsas(zonas: Zona[]): void {
  window.localStorage.setItem(CLAVE_ZONAS, JSON.stringify(zonas));
}

// El back manda ids numéricos y null donde el front usa undefined.
// Una prueba puede sembrar un id que no sea número: ahí se deja como viene.
function aFormatoApi(zona: Zona) {
  return {
    id: Number.isNaN(Number(zona.id)) ? zona.id : Number(zona.id),
    nombre: zona.nombre,
    localidad: zona.localidad,
    estrato: zona.estrato,
    precioPromedio: zona.precioPromedio,
    descripcion: zona.descripcion,
    lat: zona.lat ?? null,
    lng: zona.lng ?? null,
    imagen: zona.imagen ?? null,
    transporte: zona.transporte ?? null,
    contaminacion: zona.contaminacion ?? null,
    servicios: zona.servicios ?? null,
    distanciaUniversidad: zona.distanciaUniversidad ?? null,
    seguridad: zona.seguridad ?? null,
    ocio: zona.ocio ?? null,
    actualizadoEn: zona.actualizadoEn ?? "2026-09-01T15:00:00.000Z",
  };
}

function nombreMinimo(param: string): FiltroIndicador {
  const sinMin = param.slice(3);
  return (sinMin.charAt(0).toLowerCase() + sinMin.slice(1)) as FiltroIndicador;
}

// Los filtros de GET /zonas (R06) y de GET /mapa/zonas (R07) se llaman igual
// (estrato, precioMax, minTransporte...). /zonas suma "busqueda" y "localidad".
function zonasFiltradas(params: URLSearchParams): Zona[] {
  const minimos = { ...MINIMOS_VACIOS };
  for (const filtro of FILTROS_INDICADOR) {
    const param = `min${filtro.charAt(0).toUpperCase()}${filtro.slice(1)}`;
    minimos[nombreMinimo(param)] = params.get(param) ?? "";
  }

  return filtrarZonas(leerZonasFalsas(), {
    texto: (params.get("busqueda") ?? "").toLowerCase(),
    localidad: params.get("localidad") ?? "",
    estrato: params.get("estrato") ?? "",
    precioMax: params.get("precioMax") ? Number(params.get("precioMax")) : null,
    minimos,
    orden: "relevancia",
  });
}

function zonasDelMapa(params: URLSearchParams) {
  const filtradas = zonasFiltradas(params);

  const lat = params.get("lat");
  const lng = params.get("lng");
  if (lat === null || lng === null) {
    return filtradas.map((z) => ({ ...aFormatoApi(z), distanciaKm: null }));
  }

  const radio = Number(params.get("radioKm") ?? 3);
  return filtradas
    .filter((z) => z.lat !== undefined && z.lng !== undefined)
    .map((z) => ({
      ...aFormatoApi(z),
      distanciaKm: distanciaKm(Number(lat), Number(lng), z.lat as number, z.lng as number),
    }))
    .filter((z) => (z.distanciaKm as number) <= radio)
    .sort((a, b) => (a.distanciaKm as number) - (b.distanciaKm as number));
}

function respuesta(cuerpo: unknown, status = 200): Response {
  return {
    ok: status < 400,
    status,
    json: async () => cuerpo,
  } as Response;
}

// El "back" falso
// recuerda quién inició sesión con store.setSessionUserId, igual que el back
// real sabe quién es por el token

// El back nunca devuelve la contraseña y manda null en lo opcional
function usuarioAFormatoApi(u: store.User) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: "usuario",
    university: u.university ?? null,
    bio: u.bio ?? null,
  };
}

function usuarioDeLaSesion(): store.User | undefined {
  const id = store.getSessionUserId();
  return id ? store.getUsers().find((u) => u.id === id) : undefined;
}

type Cuerpo = Record<string, string | undefined>;

function responderUsuarios(url: URL, init?: RequestInit): Response {
  const metodo = init?.method ?? "GET";
  const cuerpo: Cuerpo = init?.body ? JSON.parse(String(init.body)) : {};
  const sinToken = respuesta({ message: "Falta el token" }, 401);

  // HU01: crea la cuenta pero NO devuelve token (como el back real)
  if (url.pathname === "/auth/register" && metodo === "POST") {
    if (store.findUserByEmail(cuerpo.email ?? "")) {
      return respuesta({ message: "Ya existe una cuenta con ese correo" }, 409);
    }
    const creado = store.createUser({
      name: cuerpo.name ?? "",
      email: cuerpo.email ?? "",
      password: cuerpo.password ?? "",
    });
    return respuesta(usuarioAFormatoApi(creado), 201);
  }

  // HU02: mismo error si el correo no existe o la clave está mal
  if (url.pathname === "/auth/login" && metodo === "POST") {
    const encontrado = store.findUserByEmail(cuerpo.email ?? "");
    if (!encontrado || encontrado.password !== cuerpo.password) {
      return respuesta({ message: "Credenciales inválidas" }, 401);
    }
    store.setSessionUserId(encontrado.id);
    return respuesta({
      accessToken: "token-de-prueba",
      user: usuarioAFormatoApi(encontrado),
    });
  }

  if (url.pathname === "/users/me") {
    const actual = usuarioDeLaSesion();
    if (!actual) return sinToken;

    if (metodo === "GET") return respuesta(usuarioAFormatoApi(actual));

    // HU03: 409 si el correo es de otra cuenta, 403 si la clave actual no coincide
    if (metodo === "PATCH") {
      const dueño = cuerpo.email ? store.findUserByEmail(cuerpo.email) : undefined;
      if (dueño && dueño.id !== actual.id) {
        return respuesta({ message: "Ya existe una cuenta con ese correo" }, 409);
      }
      if (cuerpo.newPassword && cuerpo.currentPassword !== actual.password) {
        return respuesta({ message: "La contraseña actual no es correcta" }, 403);
      }
      const actualizado = store.updateUser(actual.id, {
        name: cuerpo.name ?? actual.name,
        email: cuerpo.email ?? actual.email,
        university: cuerpo.university,
        bio: cuerpo.bio,
        ...(cuerpo.newPassword ? { password: cuerpo.newPassword } : {}),
      });
      return respuesta(usuarioAFormatoApi(actualizado));
    }

    // HU04: pide la clave para borrar; 204 sin cuerpo
    if (metodo === "DELETE") {
      if (cuerpo.password !== actual.password) {
        return respuesta({ message: "La contraseña no es correcta" }, 403);
      }
      store.deleteUser(actual.id);
      store.setSessionUserId(null);
      return respuesta(undefined, 204);
    }
  }

  return respuesta({ message: `Ruta no simulada: ${url.pathname}` }, 404);
}



function responderPreferencias(url: URL, init?: RequestInit): Response {
  const actual = usuarioDeLaSesion();
  if (!actual) return respuesta({ message: "Falta el token" }, 401);

  const metodo = init?.method ?? "GET";

  // HU08: restablecer devuelve los valores por defecto
  if (url.pathname === "/preferencias/me/reset" && metodo === "POST") {
    return respuesta(store.resetPreferences(actual.id));
  }

  if (url.pathname === "/preferencias/me") {
    // HU07: sin nada guardado, el back responde los valores por defecto
    if (metodo === "GET") {
      return respuesta(store.getPreferences(actual.id) ?? store.DEFAULT_PREFERENCES);
    }
    // HU05 y HU06: el back exige las seis
    if (metodo === "PUT") {
      const cuerpo = init?.body ? JSON.parse(String(init.body)) : {};
      const validas = Object.keys(store.DEFAULT_PREFERENCES).every((k) => {
        const v = cuerpo[k];
        return Number.isInteger(v) && v >= 1 && v <= 5;
      });
      if (!validas) {
        return respuesta({ message: ["Las seis preferencias deben ir de 1 a 5"] }, 400);
      }
      return respuesta(store.savePreferences(actual.id, cuerpo));
    }
  }

  return respuesta({ message: `Ruta no simulada: ${url.pathname}` }, 404);
}


const TIPOS_HISTORIAL = ["busqueda", "zona", "analisis", "comparacion", "apartamento", "asistente"];

function responderHistorial(url: URL, init?: RequestInit): Response {
  const actual = usuarioDeLaSesion();
  if (!actual) return respuesta({ message: "Falta el token" }, 401);

  const metodo = init?.method ?? "GET";
  const id = url.pathname.split("/")[2]; // "/historial/5" → "5"

  if (!id) {
    // HU09 y HU10: la más reciente primero
    if (metodo === "GET") {
      const tipo = url.searchParams.get("type");
      const todas = store.getHistory(actual.id);
      return respuesta(tipo ? todas.filter((e) => e.type === tipo) : todas);
    }
    // el back valida el tipo, el texto y que el enlace sea una ruta interna
    if (metodo === "POST") {
      const cuerpo = init?.body ? JSON.parse(String(init.body)) : {};
      const tipoValido = TIPOS_HISTORIAL.includes(cuerpo.type);
      const textoValido = typeof cuerpo.label === "string" && cuerpo.label.trim() !== "" && cuerpo.label.length <= 200;
      const hrefValido = cuerpo.href === undefined || /^\/(?!\/)\S*$/.test(cuerpo.href);
      if (!tipoValido || !textoValido || !hrefValido) {
        return respuesta({ message: ["Tipo, texto o enlace inválidos"] }, 400);
      }
      const creada = store.addHistoryEntry(actual.id, {
        type: cuerpo.type,
        label: cuerpo.label,
        href: cuerpo.href,
      });
      return respuesta(creada, 201);
    }
    // HU12
    if (metodo === "DELETE") {
      store.clearHistory(actual.id);
      return respuesta(undefined, 204);
    }
  } else if (metodo === "DELETE") {
    // HU11: 404 si no existe o es de otra persona
    if (!store.getHistory(actual.id).some((e) => e.id === id)) {
      return respuesta({ message: `La entrada ${id} no existe` }, 404);
    }
    store.removeHistoryEntry(actual.id, id);
    return respuesta(undefined, 204);
  }

  return respuesta({ message: `Ruta no simulada: ${url.pathname}` }, 404);
}

// ---------- Alertas, notificaciones y foro (R12, R13 y R15) ----------
// Mismas reglas que el back: lo privado exige token y es de cada persona (404 si no existe o es de otra), 
// el foro  solo el autor borra (403).


const INDICADORES = ["transporte", "contaminacion", "servicios", "distanciaUniversidad", "seguridad", "ocio"];

export type AlertaFalsa = {
  id: number;
  userId: string;
  zonaId: number;
  indicador: string;
  condicion: "mayorQue" | "menorQue";
  umbral: number;
  activa: boolean;
};

export type NotificacionFalsa = {
  id: number;
  userId: string;
  zonaId: number | null;
  zonaNombre: string;
  indicador: string;
  condicion: "mayorQue" | "menorQue";
  umbral: number;
  valor: number;
  canal: "plataforma" | "correo";
  leida: boolean;
  createdAt: string;
};

export type TemaFalso = {
  id: number;
  userId: string;
  autor: string;
  zonaId: number | null;
  zonaNombre: string | null;
  titulo: string;
  contenido: string;
  createdAt: string;
};

export type ComentarioFalso = {
  id: number;
  temaId: number;
  userId: string;
  autor: string;
  contenido: string;
  createdAt: string;
};

let alertasFalsas: AlertaFalsa[] = [];
let notificacionesFalsas: NotificacionFalsa[] = [];
let preferenciasNotifFalsas = new Map<string, { enPlataforma: boolean; correo: boolean }>();
let temasFalsos: TemaFalso[] = [];
let comentariosFalsos: ComentarioFalso[] = [];
let siguienteIdFalso = 1;

const nuevoId = () => siguienteIdFalso++;

export function reiniciarApiMock(): void {
  alertasFalsas = [];
  notificacionesFalsas = [];
  preferenciasNotifFalsas = new Map();
  temasFalsos = [];
  comentariosFalsos = [];
  siguienteIdFalso = 1;
}

// Datos de partida para las pruebas
export function sembrarAlerta(userId: string, datos: Partial<AlertaFalsa> = {}): AlertaFalsa {
  const alerta: AlertaFalsa = {
    id: nuevoId(),
    userId,
    zonaId: 1,
    indicador: "seguridad",
    condicion: "mayorQue",
    umbral: 50,
    activa: true,
    ...datos,
  };
  alertasFalsas.push(alerta);
  return alerta;
}

export function sembrarNotificacion(userId: string, datos: Partial<NotificacionFalsa> = {}): NotificacionFalsa {
  const notificacion: NotificacionFalsa = {
    id: nuevoId(),
    userId,
    zonaId: 1,
    zonaNombre: "Chapinero",
    indicador: "seguridad",
    condicion: "mayorQue",
    umbral: 50,
    valor: 60,
    canal: "plataforma",
    leida: false,
    createdAt: new Date().toISOString(),
    ...datos,
  };
  notificacionesFalsas.push(notificacion);
  return notificacion;
}

export function sembrarTema(userId: string, autor: string, datos: Partial<TemaFalso> = {}): TemaFalso {
  const tema: TemaFalso = {
    id: nuevoId(),
    userId,
    autor,
    zonaId: 1,
    zonaNombre: "Chapinero",
    titulo: "¿Cómo es vivir en Chapinero?",
    contenido: "Quiero saber cómo es el transporte y la seguridad por la noche.",
    createdAt: new Date().toISOString(),
    ...datos,
  };
  temasFalsos.push(tema);
  return tema;
}

export function sembrarComentario(
  temaId: number,
  userId: string,
  autor: string,
  contenido = "Yo viví ahí dos años y me gustó.",
): ComentarioFalso {
  const comentario: ComentarioFalso = {
    id: nuevoId(),
    temaId,
    userId,
    autor,
    contenido,
    createdAt: new Date().toISOString(),
  };
  comentariosFalsos.push(comentario);
  return comentario;
}

// Lo que quedó "guardado en el back", para revisarlo en las pruebas
export const estadoApiMock = {
  alertasDe: (userId: string) => alertasFalsas.filter((a) => a.userId === userId),
  notificacionesDe: (userId: string) => notificacionesFalsas.filter((n) => n.userId === userId),
  preferenciasNotifDe: (userId: string) => preferenciasNotifFalsas.get(userId),
  temas: () => [...temasFalsos],
  comentariosDe: (temaId: number) => comentariosFalsos.filter((c) => c.temaId === temaId),
};

function cuerpoDe(init?: RequestInit): Record<string, unknown> {
  return init?.body ? JSON.parse(String(init.body)) : {};
}

// el id de la ruta: ParseIntPipe responde 400 si no es un número entero
function idDeRuta(texto: string | undefined): number | null {
  return texto !== undefined && /^\d+$/.test(texto) ? Number(texto) : null;
}

function responderAlertas(url: URL, init?: RequestInit): Response {
  const actual = usuarioDeLaSesion();
  if (!actual) return respuesta({ message: "Falta el token" }, 401);

  const metodo = init?.method ?? "GET";
  const idTexto = url.pathname.split("/")[2];
  const propias = alertasFalsas.filter((a) => a.userId === actual.id);

  // el back valida el cuerpo (HU32 y HU33)
  function errorDeValidacion(cuerpo: Record<string, unknown>, esCreacion: boolean): Response | null {
    const { zonaId, indicador, condicion, umbral } = cuerpo;
    const invalido = [
      (esCreacion || zonaId !== undefined) && !Number.isInteger(zonaId),
      (esCreacion || indicador !== undefined) && !INDICADORES.includes(String(indicador)),
      (esCreacion || condicion !== undefined) && !["mayorQue", "menorQue"].includes(String(condicion)),
      (esCreacion || umbral !== undefined) &&
        !(Number.isInteger(umbral) && (umbral as number) >= 0 && (umbral as number) <= 100),
    ].some(Boolean);
    if (invalido) return respuesta({ message: ["Datos de la alerta inválidos"] }, 400);
    if (zonaId !== undefined && !zonasMock.some((z) => Number(z.id) === zonaId)) {
      return respuesta({ message: `La zona con id ${zonaId} no existe` }, 404);
    }
    return null;
  }

  if (idTexto === undefined) {
    if (metodo === "GET") return respuesta(propias);
    if (metodo === "POST") {
      const cuerpo = cuerpoDe(init);
      const error = errorDeValidacion(cuerpo, true);
      if (error) return error;
      const creada = sembrarAlerta(actual.id, {
        zonaId: cuerpo.zonaId as number,
        indicador: cuerpo.indicador as string,
        condicion: cuerpo.condicion as AlertaFalsa["condicion"],
        umbral: cuerpo.umbral as number,
      });
      return respuesta(creada, 201);
    }
  } else {
    const id = idDeRuta(idTexto);
    if (id === null) return respuesta({ message: "El id no es un número" }, 400);
    const alerta = propias.find((a) => a.id === id);
    if (!alerta) return respuesta({ message: `La alerta con id ${id} no existe` }, 404);

    if (metodo === "GET") return respuesta(alerta);
    if (metodo === "PATCH") {
      const cuerpo = cuerpoDe(init);
      const error = errorDeValidacion(cuerpo, false);
      if (error) return error;
      Object.assign(alerta, cuerpo);
      return respuesta(alerta);
    }
    if (metodo === "DELETE") {
      alertasFalsas = alertasFalsas.filter((a) => a.id !== id);
      return respuesta(undefined, 204);
    }
  }

  return respuesta({ message: `Ruta no simulada: ${url.pathname}` }, 404);
}

function responderNotificaciones(url: URL, init?: RequestInit): Response {
  const actual = usuarioDeLaSesion();
  if (!actual) return respuesta({ message: "Falta el token" }, 401);

  const metodo = init?.method ?? "GET";
  const partes = url.pathname.split("/"); // ["", "notificaciones", ...]
  const propias = notificacionesFalsas.filter((n) => n.userId === actual.id);

  // HU38: sin nada guardado, ambos canales activados
  if (partes[2] === "preferencias") {
    if (metodo === "GET") {
      return respuesta({
        userId: actual.id,
        ...(preferenciasNotifFalsas.get(actual.id) ?? { enPlataforma: true, correo: true }),
      });
    }
    if (metodo === "PUT") {
      const cuerpo = cuerpoDe(init);
      const guardadas = {
        ...(preferenciasNotifFalsas.get(actual.id) ?? { enPlataforma: true, correo: true }),
        ...cuerpo,
      };
      preferenciasNotifFalsas.set(actual.id, guardadas);
      return respuesta({ userId: actual.id, ...guardadas });
    }
  }

  // HU36 y HU37: la más reciente primero, con filtro opcional por canal
  if (partes[2] === undefined && metodo === "GET") {
    const canal = url.searchParams.get("canal");
    const lista = canal ? propias.filter((n) => n.canal === canal) : propias;
    return respuesta([...lista].sort((a, b) => b.id - a.id));
  }

  if (partes[2] === "leidas" && metodo === "PATCH") {
    propias.forEach((n) => {
      n.leida = true;
    });
    return respuesta(undefined, 204);
  }

  const id = idDeRuta(partes[2]);
  if (id !== null) {
    const notificacion = propias.find((n) => n.id === id);
    if (!notificacion) return respuesta({ message: `La notificación con id ${id} no existe` }, 404);
    if (partes[3] === "leida" && metodo === "PATCH") {
      notificacion.leida = true;
      return respuesta(notificacion);
    }
    if (partes[3] === undefined && metodo === "DELETE") {
      notificacionesFalsas = notificacionesFalsas.filter((n) => n.id !== id);
      return respuesta(undefined, 204);
    }
  }

  return respuesta({ message: `Ruta no simulada: ${url.pathname}` }, 404);
}

function responderForo(url: URL, init?: RequestInit): Response {
  const metodo = init?.method ?? "GET";
  const partes = url.pathname.split("/");
  const actual = usuarioDeLaSesion();
  const sinToken = respuesta({ message: "Falta el token" }, 401);

  if (partes[2] === "temas") {
    const temaId = idDeRuta(partes[3]);

    // HU42: Del más reciente al más antiguo, con filtro por zona
    if (partes[3] === undefined && metodo === "GET") {
      const zonaId = url.searchParams.get("zonaId");
      const lista = zonaId ? temasFalsos.filter((t) => t.zonaId === Number(zonaId)) : temasFalsos;
      return respuesta([...lista].sort((a, b) => b.id - a.id));
    }

    // HU39
    if (partes[3] === undefined && metodo === "POST") {
      if (!actual) return sinToken;
      const { titulo, contenido, zonaId } = cuerpoDe(init) as {
        titulo?: string;
        contenido?: string;
        zonaId?: number;
      };
      if (!titulo?.trim() || !contenido?.trim()) {
        return respuesta({ message: ["El título y el contenido son obligatorios"] }, 400);
      }
      const zona = zonaId === undefined ? undefined : zonasMock.find((z) => Number(z.id) === zonaId);
      if (zonaId !== undefined && !zona) {
        return respuesta({ message: `La zona con id ${zonaId} no existe` }, 404);
      }
      return respuesta(
        sembrarTema(actual.id, actual.name, {
          titulo,
          contenido,
          zonaId: zonaId ?? null,
          zonaNombre: zona?.nombre ?? null,
        }),
        201,
      );
    }

    if (partes[3] !== undefined && temaId === null) {
      return respuesta({ message: "El id no es un número" }, 400);
    }
    const tema = temasFalsos.find((t) => t.id === temaId);

    if (temaId !== null && !tema) {
      return respuesta({ message: `El tema con id ${temaId} no existe` }, 404);
    }

    if (tema && partes[4] === undefined && metodo === "GET") return respuesta(tema);

    // HU41: solo el autor borra; se borran también sus comentarios
    if (tema && partes[4] === undefined && metodo === "DELETE") {
      if (!actual) return sinToken;
      if (tema.userId !== actual.id) {
        return respuesta({ message: "Solo puedes eliminar tus propias publicaciones" }, 403);
      }
      temasFalsos = temasFalsos.filter((t) => t.id !== tema.id);
      comentariosFalsos = comentariosFalsos.filter((c) => c.temaId !== tema.id);
      return respuesta(undefined, 204);
    }

    if (tema && partes[4] === "comentarios") {
      // HU42: del más antiguo al más reciente
      if (metodo === "GET") {
        return respuesta([...comentariosFalsos.filter((c) => c.temaId === tema.id)].sort((a, b) => a.id - b.id));
      }
      // HU40
      if (metodo === "POST") {
        if (!actual) return sinToken;
        const { contenido } = cuerpoDe(init) as { contenido?: string };
        if (!contenido?.trim()) return respuesta({ message: ["El comentario es obligatorio"] }, 400);
        return respuesta(sembrarComentario(tema.id, actual.id, actual.name, contenido), 201);
      }
    }
  }

  // HU41
  if (partes[2] === "comentarios" && metodo === "DELETE") {
    if (!actual) return sinToken;
    const id = idDeRuta(partes[3]);
    if (id === null) return respuesta({ message: "El id no es un número" }, 400);
    const comentario = comentariosFalsos.find((c) => c.id === id);
    if (!comentario) return respuesta({ message: `El comentario con id ${id} no existe` }, 404);
    if (comentario.userId !== actual.id) {
      return respuesta({ message: "Solo puedes eliminar tus propios comentarios" }, 403);
    }
    comentariosFalsos = comentariosFalsos.filter((c) => c.id !== id);
    return respuesta(undefined, 204);
  }

  return respuesta({ message: `Ruta no simulada: ${url.pathname}` }, 404);
}

// R04. El back pide rol admin en crear, editar y borrar; aquí no se simula el
// rol, porque eso lo prueban las e2e y la colección de Postman.
function responderZonas(url: URL, init?: RequestInit): Response {
  const metodo = init?.method ?? "GET";
  const cuerpo = init?.body ? JSON.parse(String(init.body)) : {};
  const id = url.pathname.split("/")[2]; // "/zonas/3" → "3"

  const zonas = leerZonasFalsas();
  const repetido = (nombre: string, exceptoId?: string) =>
    zonas.some(
      (z) => z.id !== exceptoId && z.nombre.trim().toLowerCase() === String(nombre).trim().toLowerCase(),
    );

  if (!id) {
    if (metodo === "GET") {
      return respuesta(zonasFiltradas(url.searchParams).map(aFormatoApi));
    }
    if (metodo === "POST") {
      if (repetido(cuerpo.nombre)) {
        return respuesta({ message: `Ya existe una zona con el nombre ${cuerpo.nombre}` }, 409);
      }
      const numericos = zonas.map((z) => Number(z.id)).filter((n) => !Number.isNaN(n));
      const nueva: Zona = {
        ...cuerpo,
        id: String(Math.max(0, ...numericos) + 1),
        puntaje: 0,
        likes: 0,
      };
      guardarZonasFalsas([...zonas, nueva]);
      return respuesta(aFormatoApi(nueva), 201);
    }
  }

  const zona = zonas.find((z) => z.id === id);
  if (!zona) return respuesta({ message: `La zona con id ${id} no existe` }, 404);

  if (metodo === "GET") return respuesta(aFormatoApi(zona));

  if (metodo === "PUT") {
    if (repetido(cuerpo.nombre, id)) {
      return respuesta({ message: `Ya existe una zona con el nombre ${cuerpo.nombre}` }, 409);
    }
    const guardada: Zona = { ...zona, ...cuerpo };
    guardarZonasFalsas(zonas.map((z) => (z.id === id ? guardada : z)));
    return respuesta(aFormatoApi(guardada));
  }

  if (metodo === "DELETE") {
    guardarZonasFalsas(zonas.filter((z) => z.id !== id));
    return respuesta(undefined, 204);
  }

  return respuesta({ message: `Ruta no simulada: ${url.pathname}` }, 404);
}

function mensajeApi(
  m: { id: string; role: "user" | "assistant"; text: string },
  creado: string,
  datos: unknown = null,
) {
  return { id: m.id, rol: m.role, texto: m.text, datos, createdAt: creado };
}

function responderAsistente(url: URL, init?: RequestInit): Response {
  const actual = usuarioDeLaSesion();
  if (!actual) return respuesta({ message: "Falta el token" }, 401);

  const metodo = init?.method ?? "GET";
  const partes = url.pathname.split("/"); // ["", "asistente", "conversaciones", "5", "mensajes"]
  const id = partes[3];
  const subruta = partes[4];

  if (!id) {
    // HU15: nueva conversación
    if (metodo === "POST") {
      const conv = store.createConversation(actual.id);
      return respuesta({ id: conv.id, createdAt: conv.createdAt, mensajes: [] }, 201);
    }
    // HU15: mis conversaciones, la más reciente primero
    if (metodo === "GET") {
      return respuesta(
        store.getConversations(actual.id).map((c) => ({
          id: c.id,
          createdAt: c.createdAt,
          mensajes: c.messages.map((m) => mensajeApi(m, c.createdAt)),
        })),
      );
    }
  } else if (subruta === "mensajes" && metodo === "POST") {
    // 404 si no existe o es de otra persona
    const conv = store.getConversations(actual.id).find((c) => c.id === id);
    if (!conv) return respuesta({ message: `La conversación ${id} no existe` }, 404);

    const cuerpo = init?.body ? JSON.parse(String(init.body)) : {};
    const texto = typeof cuerpo.texto === "string" ? cuerpo.texto.trim() : "";
    const idiomaValido = cuerpo.idioma === undefined || ["es", "en"].includes(cuerpo.idioma);
    if (!texto || texto.length > 1000 || !idiomaValido) {
      return respuesta({ message: ["Texto o idioma inválidos"] }, 400);
    }

    // HU13 y HU14: con menos de 3 palabras entre todos los mensajes pide más detalle
    const palabras = [...conv.messages.filter((m) => m.role === "user").map((m) => m.text), texto]
      .join(" ")
      .split(/\s+/)
      .filter(Boolean).length;
    const aclarar = palabras < 3;
    const textoRespuesta = aclarar
      ? "Cuéntame un poco más: ¿qué tan importante es el precio, el transporte o la tranquilidad de la zona?"
      : "Estas son las zonas que mejor coinciden con lo que buscas: Chapinero (80% coincidencia).";

    store.appendMessage(actual.id, id, { role: "user", text: texto });
    const guardada = store.appendMessage(actual.id, id, { role: "assistant", text: textoRespuesta });
    const [usuarioMsg, asistenteMsg] = guardada.messages.slice(-2);

    // el back deja la consulta en el historial
    store.addHistoryEntry(actual.id, {
      type: "asistente",
      label: texto.length > 60 ? `${texto.slice(0, 57)}…` : texto,
      href: `/${cuerpo.idioma ?? "es"}/asistente`,
    });

    return respuesta(
      {
        usuario: mensajeApi(usuarioMsg, conv.createdAt),
        asistente: mensajeApi(asistenteMsg, conv.createdAt, {
          tipo: aclarar ? "aclarar" : "resultados",
          zonas: [],
          fueraDePresupuesto: false,
        }),
      },
      201,
    );
  }

  return respuesta({ message: `Ruta no simulada: ${url.pathname}` }, 404);
}


export function responderComoElBack(entrada: RequestInfo | URL, init?: RequestInit): Response {
  const url = new URL(String(entrada), "http://localhost:8080");
  const params = url.searchParams;

  if (url.pathname.startsWith("/auth/") || url.pathname === "/users/me") {
    return responderUsuarios(url, init);
  }

  if (url.pathname.startsWith("/preferencias/")) {
    return responderPreferencias(url, init);
  }

  if (url.pathname === "/historial" || url.pathname.startsWith("/historial/")) {
    return responderHistorial(url, init);
  }

  if (url.pathname === "/asistente/conversaciones" || url.pathname.startsWith("/asistente/conversaciones/")) {
      return responderAsistente(url, init);
    }


  if (url.pathname === "/alertas" || url.pathname.startsWith("/alertas/")) {
    return responderAlertas(url, init);
  }

  if (url.pathname.startsWith("/notificaciones")) {
    return responderNotificaciones(url, init);
  }

  if (url.pathname.startsWith("/foro/")) {
    return responderForo(url, init);
  }

  if (url.pathname === "/zonas" || url.pathname.startsWith("/zonas/")) {
    return responderZonas(url, init);
  }
  if (url.pathname === "/mapa/zonas") {
    return respuesta(zonasDelMapa(params));
  }
  if (url.pathname === "/datos/actualizaciones") {
    return respuesta([]);
  }
  return respuesta({ message: `Ruta no simulada: ${url.pathname}` }, 404);
}