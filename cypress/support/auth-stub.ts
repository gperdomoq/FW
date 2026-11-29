/// <reference types="cypress" />


const API = "http://localhost:8080";

type UsuarioFalso = {
  id: string | number;
  name: string;
  email: string;
  password: string;
  role: "usuario" | "admin";
  university: string | null;
  bio: string | null;
};

type EntradaFalsa = {
  id: number;
  userId: string;
  type: string;
  label: string;
  href: string | null;
  createdAt: string;
};

type Cuerpo = Record<string, string | undefined>;

// el front corre en :3000 y el back en :8080 
const cors = {
  "access-control-allow-origin": "http://localhost:3000",
  "access-control-allow-headers": "authorization, content-type",
  "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
};

// Preferencias: valores por defecto del back (todo en 3)
const PREFERENCIAS_POR_DEFECTO = {
  transporte: 3,
  precio: 3,
  seguridad: 3,
  calidadAire: 3,
  restaurantesOcio: 3,
  serviciosEsenciales: 3,
};

// Los seis tipos que acepta el back en el historial
const TIPOS_HISTORIAL = ["busqueda", "zona", "analisis", "comparacion", "apartamento", "asistente"];

// Estado en memoria: se vacía antes de cada prueba
let usuarios: UsuarioFalso[] = [];
let siguienteId = 1;
const preferenciasGuardadas = new Map<string, typeof PREFERENCIAS_POR_DEFECTO>();
let entradasHistorial: EntradaFalsa[] = [];
let siguienteEntrada = 1;

const tokenDe = (u: { id: string | number }) => `token-falso-${u.id}`;

// El back nunca devuelve la contraseña
function publico(u: UsuarioFalso) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    university: u.university,
    bio: u.bio,
  };
}

// Para specs que necesitan arrancar ya logueados, deja la cuenta en el back falso y devuelve el token para guardarlo.
export function sembrarUsuarioFalso(u: {
  id: string | number;
  name: string;
  email: string;
  password: string;
}): string {
  if (!usuarios.some((x) => String(x.id) === String(u.id))) {
    usuarios.push({ ...u, role: "usuario", university: null, bio: null });
  }
  return tokenDe(u);
}

// Quién es la persona del token (para los stubs de alertas, notificaciones y foro)
export function usuarioDelToken(cabecera: unknown): { id: string; name: string } | null {
  const u = usuarios.find((x) => String(cabecera ?? "") === `Bearer ${tokenDe(x)}`);
  return u ? { id: String(u.id), name: u.name } : null;
}

// La primera cuenta creada en la prueba actual
export function primerUsuarioFalso(): { id: string; name: string } | null {
  const u = usuarios[0];
  return u ? { id: String(u.id), name: u.name } : null;
}

beforeEach(() => {
  usuarios = [];
  siguienteId = 1;
  preferenciasGuardadas.clear();
  entradasHistorial = [];
  siguienteEntrada = 1;

  const responder = (
    req: { reply: (r: object) => void },
    statusCode: number,
    body?: unknown,
  ) => req.reply({ statusCode, body, headers: cors });

  // HU01 y HU02
  cy.intercept(`${API}/auth/*`, (req) => {
    if (req.method === "OPTIONS") return responder(req, 204);
    const c = (req.body ?? {}) as Cuerpo;
    const correo = (c.email ?? "").trim().toLowerCase();

    if (req.url.endsWith("/auth/register")) {
      if (usuarios.some((u) => u.email.toLowerCase() === correo)) {
        return responder(req, 409, { message: "Ya existe una cuenta con ese correo" });
      }
      const nuevo: UsuarioFalso = {
        id: siguienteId++,
        name: c.name ?? "",
        email: correo,
        password: c.password ?? "",
        role: "usuario",
        university: null,
        bio: null,
      };
      usuarios.push(nuevo);
      // como el back real: crea la cuenta (201) y NO devuelve token
      return responder(req, 201, publico(nuevo));
    }

    if (req.url.endsWith("/auth/login")) {
      const u = usuarios.find((x) => x.email.toLowerCase() === correo);
      if (!u || u.password !== c.password) {
        return responder(req, 401, { message: "Credenciales inválidas" });
      }
      return responder(req, 200, { accessToken: tokenDe(u), user: publico(u) });
    }

    return responder(req, 404, { message: "Ruta no simulada" });
  });

  // HU03 y HU04: la persona sale del token que manda el front
  cy.intercept(`${API}/users/me`, (req) => {
    if (req.method === "OPTIONS") return responder(req, 204);

    const cabecera = String(req.headers["authorization"] ?? "");
    const actual = usuarios.find(
      (u) => cabecera === `Bearer ${tokenDe(u)}`,
    );
    if (!actual) return responder(req, 401, { message: "Falta el token" });

    const c = (req.body ?? {}) as Cuerpo;

    if (req.method === "GET") return responder(req, 200, publico(actual));

    if (req.method === "PATCH") {
      const dueño = usuarios.find(
        (u) => u.email.toLowerCase() === (c.email ?? "").toLowerCase(),
      );
      if (dueño && dueño !== actual) {
        return responder(req, 409, { message: "Ya existe una cuenta con ese correo" });
      }
      // cambiar la clave exige la clave actual (403 si no coincide)
      if (c.newPassword && c.currentPassword !== actual.password) {
        return responder(req, 403, { message: "La contraseña actual no es correcta" });
      }
      actual.name = c.name ?? actual.name;
      actual.email = c.email ?? actual.email;
      actual.university = c.university ?? null;
      actual.bio = c.bio ?? null;
      if (c.newPassword) actual.password = c.newPassword;
      return responder(req, 200, publico(actual));
    }

    if (req.method === "DELETE") {
      if (c.password !== actual.password) {
        return responder(req, 403, { message: "La contraseña no es correcta" });
      }
      usuarios = usuarios.filter((u) => u !== actual);
      return responder(req, 204);
    }

    return responder(req, 404, { message: "Ruta no simulada" });
  });

  // HU05 a HU08: preferencias de la persona del token
  cy.intercept(`${API}/preferencias/**`, (req) => {
    if (req.method === "OPTIONS") return responder(req, 204);

    const cabecera = String(req.headers["authorization"] ?? "");
    const actual = usuarios.find((u) => cabecera === `Bearer ${tokenDe(u)}`);
    if (!actual) return responder(req, 401, { message: "Falta el token" });

    const clave = String(actual.id);

    // HU08: restablecer = volver a los valores por defecto
    if (req.url.endsWith("/preferencias/me/reset") && req.method === "POST") {
      preferenciasGuardadas.delete(clave);
      return responder(req, 200, PREFERENCIAS_POR_DEFECTO);
    }

    if (req.url.endsWith("/preferencias/me")) {
      // HU07: sin nada guardado, el back responde los valores por defecto
      if (req.method === "GET") {
        return responder(
          req,
          200,
          preferenciasGuardadas.get(clave) ?? PREFERENCIAS_POR_DEFECTO,
        );
      }
      // HU05 y HU06: el back exige las seis, enteros de 1 a 5 (si no, 400)
      if (req.method === "PUT") {
        const c = (req.body ?? {}) as Record<string, unknown>;
        const claves = Object.keys(PREFERENCIAS_POR_DEFECTO) as (keyof typeof PREFERENCIAS_POR_DEFECTO)[];
        const validas = claves.every(
          (k) => Number.isInteger(c[k]) && (c[k] as number) >= 1 && (c[k] as number) <= 5,
        );
        if (!validas) {
          return responder(req, 400, { message: ["Las seis preferencias deben ir de 1 a 5"] });
        }
        const nuevas = { ...PREFERENCIAS_POR_DEFECTO };
        for (const k of claves) nuevas[k] = c[k] as number;
        preferenciasGuardadas.set(clave, nuevas);
        return responder(req, 200, nuevas);
      }
    }

    return responder(req, 404, { message: "Ruta no simulada" });
  });

  // HU09 a HU12: historial de la persona del token.
  // Rutas: /historial, /historial?type=zona y /historial/5
  cy.intercept({ url: /^http:\/\/localhost:8080\/historial(\/[^/?]+)?(\?.*)?$/ }, (req) => {
    if (req.method === "OPTIONS") return responder(req, 204);

    const cabecera = String(req.headers["authorization"] ?? "");
    const actual = usuarios.find((u) => cabecera === `Bearer ${tokenDe(u)}`);
    if (!actual) return responder(req, 401, { message: "Falta el token" });

    const clave = String(actual.id);
    const ruta = new URL(req.url);
    const idEnRuta = ruta.pathname.split("/")[2]; // "/historial/5" → "5"

    if (!idEnRuta) {
      // HU09 y HU10: solo las de esta persona, la más reciente primero; ?type= filtra
      if (req.method === "GET") {
        const tipo = ruta.searchParams.get("type");
        const lista = entradasHistorial
          .filter((e) => e.userId === clave && (!tipo || e.type === tipo))
          .sort((a, b) => b.id - a.id)
          .map((e) => ({
            id: e.id,
            type: e.type,
            label: e.label,
            href: e.href,
            createdAt: e.createdAt,
          }));
        return responder(req, 200, lista);
      }

      // el back valida tipo, texto y que el enlace sea una ruta interna
      if (req.method === "POST") {
        const c = (req.body ?? {}) as Record<string, unknown>;
        const label = c.label;
        const href = c.href;
        const tipoValido = typeof c.type === "string" && TIPOS_HISTORIAL.includes(c.type);
        const textoValido = typeof label === "string" && label.trim() !== "" && label.length <= 200;
        const hrefValido =
          href === undefined || (typeof href === "string" && /^\/(?!\/)\S*$/.test(href));
        if (!tipoValido || !textoValido || !hrefValido) {
          return responder(req, 400, { message: ["Tipo, texto o enlace inválidos"] });
        }
        const nueva: EntradaFalsa = {
          id: siguienteEntrada++,
          userId: clave,
          type: c.type as string,
          label: label as string,
          href: (href as string | undefined) ?? null,
          createdAt: new Date().toISOString(),
        };
        entradasHistorial.push(nueva);
        return responder(req, 201, {
          id: nueva.id,
          type: nueva.type,
          label: nueva.label,
          href: nueva.href,
          createdAt: nueva.createdAt,
        });
      }

      // HU12: vaciar solo lo de esta persona
      if (req.method === "DELETE") {
        entradasHistorial = entradasHistorial.filter((e) => e.userId !== clave);
        return responder(req, 204);
      }
    } else if (req.method === "DELETE") {
      // HU11: 404 si no existe o es de otra persona
      const hay = entradasHistorial.some(
        (e) => String(e.id) === idEnRuta && e.userId === clave,
      );
      if (!hay) return responder(req, 404, { message: `La entrada ${idEnRuta} no existe` });
      entradasHistorial = entradasHistorial.filter((e) => String(e.id) !== idEnRuta);
      return responder(req, 204);
    }

    return responder(req, 404, { message: "Ruta no simulada" });
  });
});
