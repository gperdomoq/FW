/// <reference types="cypress" />

import { primerUsuarioFalso, usuarioDelToken } from "./auth-stub";
import { zonasMock } from "../../src/data/zonas";

const cors = {
  "access-control-allow-origin": "http://localhost:3000",
  "access-control-allow-headers": "authorization, content-type",
  "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
};

const INDICADORES = ["transporte", "contaminacion", "servicios", "distanciaUniversidad", "seguridad", "ocio"];

type Condicion = "mayorQue" | "menorQue";
type Alerta = { id: number; userId: string; zonaId: number; indicador: string; condicion: Condicion; umbral: number; activa: boolean };
type Notificacion = {
  id: number; userId: string; zonaId: number | null; zonaNombre: string; indicador: string; condicion: Condicion;
  umbral: number; valor: number; canal: "plataforma" | "correo"; leida: boolean; createdAt: string;
};
type Tema = { id: number; userId: string; autor: string; zonaId: number | null; zonaNombre: string | null; titulo: string; contenido: string; createdAt: string };
type Comentario = { id: number; temaId: number; userId: string; autor: string; contenido: string; createdAt: string };
type Preferencias = { enPlataforma: boolean; correo: boolean };

let alertas: Alerta[] = [];
let notificaciones: Notificacion[] = [];
let temas: Tema[] = [];
let comentarios: Comentario[] = [];
const preferencias = new Map<string, Preferencias>();
let siguiente = 1;
const nuevoId = () => siguiente++;

export function sembrarNotificacionFalsa(datos: Partial<Omit<Notificacion, "id" | "userId">> = {}): void {
  const dueño = primerUsuarioFalso();
  if (!dueño) throw new Error("Primero hay que registrar o iniciar sesión con un usuario");
  notificaciones.push({
    id: nuevoId(),
    userId: dueño.id,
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
  });
}

type Req = { method: string; url: string; headers: Record<string, string | string[] | undefined>; body?: unknown; reply: (r: object) => void };

const idNumerico = (t: string | undefined) => (t !== undefined && /^\d+$/.test(t) ? Number(t) : null);
const cuerpoDe = (req: Req) => (req.body ?? {}) as Record<string, unknown>;

beforeEach(() => {
  alertas = [];
  notificaciones = [];
  temas = [];
  comentarios = [];
  preferencias.clear();
  siguiente = 1;

  const responder = (req: Req, statusCode: number, body?: unknown) => req.reply({ statusCode, body, headers: cors });

  // ---- R06: GET /zonas con los filtros de /mapa/zonas (+ busqueda y localidad)
  cy.intercept({ method: "GET", url: /^http:\/\/localhost:8080\/zonas(\?.*)?$/ }, (req: Req) => {
    const p = new URL(req.url).searchParams;
    const num = (k: string) => (p.get(k) === null ? null : Number(p.get(k)));
    const texto = (p.get("busqueda") ?? "").toLowerCase();
    const zonas = zonasMock.filter((z) => {
      if (texto && !`${z.nombre} ${z.localidad}`.toLowerCase().includes(texto)) return false;
      if (p.get("localidad") && z.localidad !== p.get("localidad")) return false;
      if (num("estrato") !== null && z.estrato !== num("estrato")) return false;
      if (num("precioMax") !== null && z.precioPromedio > (num("precioMax") as number)) return false;
      for (const k of ["transporte", "seguridad", "servicios", "ocio"] as const) {
        const min = num(`min${k[0].toUpperCase()}${k.slice(1)}`);
        if (min !== null && (z[k] ?? 0) < min) return false;
      }
      const minAire = num("minCalidadAire");
      if (minAire !== null && (z.contaminacion ?? 100) > 100 - minAire) return false;
      return true;
    });
    responder(req, 200, zonas.map((z) => ({ ...z, id: Number(z.id), lat: z.lat ?? null, lng: z.lng ?? null, imagen: z.imagen ?? null })));
  });

  // ---- R12: alertas del usuario del token
  cy.intercept({ url: /^http:\/\/localhost:8080\/alertas(\/[^/?]+)?(\?.*)?$/ }, (req: Req) => {
    if (req.method === "OPTIONS") return responder(req, 204);
    const actual = usuarioDelToken(req.headers["authorization"]);
    if (!actual) return responder(req, 401, { message: "Falta el token" });
    const propias = alertas.filter((a) => a.userId === actual.id);
    const idTexto = new URL(req.url).pathname.split("/")[2];

    const validar = (c: Record<string, unknown>, creacion: boolean) => {
      const malo = [
        (creacion || c.zonaId !== undefined) && !Number.isInteger(c.zonaId),
        (creacion || c.indicador !== undefined) && !INDICADORES.includes(String(c.indicador)),
        (creacion || c.condicion !== undefined) && !["mayorQue", "menorQue"].includes(String(c.condicion)),
        (creacion || c.umbral !== undefined) && !(Number.isInteger(c.umbral) && (c.umbral as number) >= 0 && (c.umbral as number) <= 100),
      ].some(Boolean);
      return malo ? { message: ["Datos de la alerta inválidos"] } : null;
    };

    if (idTexto === undefined) {
      if (req.method === "GET") return responder(req, 200, propias);
      if (req.method === "POST") {
        const c = cuerpoDe(req);
        const error = validar(c, true);
        if (error) return responder(req, 400, error);
        if (!zonasMock.some((z) => Number(z.id) === c.zonaId)) return responder(req, 404, { message: `La zona con id ${c.zonaId} no existe` });
        const nueva: Alerta = { id: nuevoId(), userId: actual.id, zonaId: c.zonaId as number, indicador: c.indicador as string, condicion: c.condicion as Condicion, umbral: c.umbral as number, activa: true };
        alertas.push(nueva);
        return responder(req, 201, nueva);
      }
    } else {
      const id = idNumerico(idTexto);
      if (id === null) return responder(req, 400, { message: "El id no es un número" });
      const alerta = propias.find((a) => a.id === id);
      if (!alerta) return responder(req, 404, { message: `La alerta con id ${id} no existe` });
      if (req.method === "GET") return responder(req, 200, alerta);
      if (req.method === "PATCH") {
        const c = cuerpoDe(req);
        const error = validar(c, false);
        if (error) return responder(req, 400, error);
        Object.assign(alerta, c);
        return responder(req, 200, alerta);
      }
      if (req.method === "DELETE") {
        alertas = alertas.filter((a) => a.id !== id);
        return responder(req, 204);
      }
    }
    return responder(req, 404, { message: "Ruta no simulada" });
  });

  // ---- R13: notificaciones y preferencias
  cy.intercept({ url: /^http:\/\/localhost:8080\/notificaciones(\/[^?]*)?(\?.*)?$/ }, (req: Req) => {
    if (req.method === "OPTIONS") return responder(req, 204);
    const actual = usuarioDelToken(req.headers["authorization"]);
    if (!actual) return responder(req, 401, { message: "Falta el token" });
    const ruta = new URL(req.url);
    const partes = ruta.pathname.split("/");
    const propias = notificaciones.filter((n) => n.userId === actual.id);
    const porDefecto: Preferencias = { enPlataforma: true, correo: true };

    if (partes[2] === "preferencias") {
      if (req.method === "GET") return responder(req, 200, { userId: actual.id, ...(preferencias.get(actual.id) ?? porDefecto) });
      if (req.method === "PUT") {
        const guardadas = { ...(preferencias.get(actual.id) ?? porDefecto), ...cuerpoDe(req) } as Preferencias;
        preferencias.set(actual.id, guardadas);
        return responder(req, 200, { userId: actual.id, ...guardadas });
      }
    }
    if (partes[2] === undefined && req.method === "GET") {
      const canal = ruta.searchParams.get("canal");
      const lista = (canal ? propias.filter((n) => n.canal === canal) : propias).sort((a, b) => b.id - a.id);
      return responder(req, 200, lista);
    }
    if (partes[2] === "leidas" && req.method === "PATCH") {
      propias.forEach((n) => { n.leida = true; });
      return responder(req, 204);
    }
    const id = idNumerico(partes[2]);
    if (id !== null) {
      const n = propias.find((x) => x.id === id);
      if (!n) return responder(req, 404, { message: `La notificación con id ${id} no existe` });
      if (partes[3] === "leida" && req.method === "PATCH") { n.leida = true; return responder(req, 200, n); }
      if (partes[3] === undefined && req.method === "DELETE") {
        notificaciones = notificaciones.filter((x) => x.id !== id);
        return responder(req, 204);
      }
    }
    return responder(req, 404, { message: "Ruta no simulada" });
  });

  // ---- R15: foro 
  cy.intercept({ url: /^http:\/\/localhost:8080\/foro\/.*$/ }, (req: Req) => {
    if (req.method === "OPTIONS") return responder(req, 204);
    const actual = usuarioDelToken(req.headers["authorization"]);
    const sinToken = () => responder(req, 401, { message: "Falta el token" });
    const ruta = new URL(req.url);
    const partes = ruta.pathname.split("/"); 

    if (partes[2] === "temas") {
      if (partes[3] === undefined && req.method === "GET") {
        const zonaId = ruta.searchParams.get("zonaId");
        const lista = (zonaId ? temas.filter((t) => t.zonaId === Number(zonaId)) : temas).slice().sort((a, b) => b.id - a.id);
        return responder(req, 200, lista);
      }
      if (partes[3] === undefined && req.method === "POST") {
        if (!actual) return sinToken();
        const { titulo, contenido, zonaId } = cuerpoDe(req) as { titulo?: string; contenido?: string; zonaId?: number };
        if (!titulo?.trim() || !contenido?.trim()) return responder(req, 400, { message: ["El título y el contenido son obligatorios"] });
        const zona = zonaId === undefined ? undefined : zonasMock.find((z) => Number(z.id) === zonaId);
        if (zonaId !== undefined && !zona) return responder(req, 404, { message: `La zona con id ${zonaId} no existe` });
        const nuevo: Tema = { id: nuevoId(), userId: actual.id, autor: actual.name, zonaId: zonaId ?? null, zonaNombre: zona?.nombre ?? null, titulo, contenido, createdAt: new Date().toISOString() };
        temas.push(nuevo);
        return responder(req, 201, nuevo);
      }
      const temaId = idNumerico(partes[3]);
      if (partes[3] !== undefined && temaId === null) return responder(req, 400, { message: "El id no es un número" });
      const tema = temas.find((t) => t.id === temaId);
      if (!tema) return responder(req, 404, { message: `El tema con id ${partes[3]} no existe` });
      if (partes[4] === undefined && req.method === "GET") return responder(req, 200, tema);
      if (partes[4] === undefined && req.method === "DELETE") {
        if (!actual) return sinToken();
        if (tema.userId !== actual.id) return responder(req, 403, { message: "Solo puedes eliminar tus propias publicaciones" });
        temas = temas.filter((t) => t.id !== tema.id);
        comentarios = comentarios.filter((c) => c.temaId !== tema.id);
        return responder(req, 204);
      }
      if (partes[4] === "comentarios") {
        if (req.method === "GET") return responder(req, 200, comentarios.filter((c) => c.temaId === tema.id).sort((a, b) => a.id - b.id));
        if (req.method === "POST") {
          if (!actual) return sinToken();
          const { contenido } = cuerpoDe(req) as { contenido?: string };
          if (!contenido?.trim()) return responder(req, 400, { message: ["El comentario es obligatorio"] });
          const nuevo: Comentario = { id: nuevoId(), temaId: tema.id, userId: actual.id, autor: actual.name, contenido, createdAt: new Date().toISOString() };
          comentarios.push(nuevo);
          return responder(req, 201, nuevo);
        }
      }
    }
    if (partes[2] === "comentarios" && req.method === "DELETE") {
      if (!actual) return sinToken();
      const id = idNumerico(partes[3]);
      if (id === null) return responder(req, 400, { message: "El id no es un número" });
      const c = comentarios.find((x) => x.id === id);
      if (!c) return responder(req, 404, { message: `El comentario con id ${id} no existe` });
      if (c.userId !== actual.id) return responder(req, 403, { message: "Solo puedes eliminar tus propios comentarios" });
      comentarios = comentarios.filter((x) => x.id !== id);
      return responder(req, 204);
    }
    return responder(req, 404, { message: "Ruta no simulada" });
  });
});
