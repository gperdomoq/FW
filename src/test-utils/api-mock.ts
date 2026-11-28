// API falsa para las pruebas. Responde las rutas del back con los datos de
// ejemplo, así las pruebas de componentes no salen a la red.
// Las reglas son las mismas del back: /mapa/zonas filtra y ordena por cercanía,
// y /auth y /users/me se comportan como el back real (409, 401, 403).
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

// El back manda ids numéricos y null donde el front usa undefined
function aFormatoApi(zona: Zona) {
  return {
    id: Number(zona.id),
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

function zonasDelMapa(params: URLSearchParams) {
  const minimos = { ...MINIMOS_VACIOS };
  for (const filtro of FILTROS_INDICADOR) {
    const param = `min${filtro.charAt(0).toUpperCase()}${filtro.slice(1)}`;
    minimos[nombreMinimo(param)] = params.get(param) ?? "";
  }

  const filtradas = filtrarZonas(zonasMock, {
    texto: "",
    localidad: "",
    estrato: params.get("estrato") ?? "",
    precioMax: params.get("precioMax") ? Number(params.get("precioMax")) : null,
    minimos,
    orden: "relevancia",
  });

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


  if (url.pathname === "/zonas") {
    return respuesta(zonasMock.map(aFormatoApi));
  }
  if (url.pathname.startsWith("/zonas/")) {
    const id = url.pathname.split("/")[2];
    const zona = zonasMock.find((z) => z.id === id);
    return zona
      ? respuesta(aFormatoApi(zona))
      : respuesta({ message: `La zona con id ${id} no existe` }, 404);
  }
  if (url.pathname === "/mapa/zonas") {
    return respuesta(zonasDelMapa(params));
  }
  if (url.pathname === "/datos/actualizaciones") {
    return respuesta([]);
  }
  return respuesta({ message: `Ruta no simulada: ${url.pathname}` }, 404);
}