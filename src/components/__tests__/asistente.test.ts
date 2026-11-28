import { interpretar, recomendar } from "@/lib/asistente";
import { DEFAULT_PREFERENCES, type Apartamento } from "@/lib/storage";
import type { Zona } from "@/services/zonas";

const zonas: Zona[] = [
  { id: "1", nombre: "Chapinero", localidad: "Chapinero", precioPromedio: 1800000, puntaje: 4, likes: 0, descripcion: "", estrato: 4, transporte: 95, seguridad: 60, contaminacion: 60, servicios: 95, ocio: 98, distanciaUniversidad: 90 },
  { id: "2", nombre: "La Candelaria", localidad: "La Candelaria", precioPromedio: 1000000, puntaje: 4, likes: 0, descripcion: "", estrato: 2, transporte: 80, seguridad: 40, contaminacion: 70, servicios: 70, ocio: 80, distanciaUniversidad: 95 },
  { id: "99", nombre: "Zona Nueva", localidad: "Suba", precioPromedio: 1200000, puntaje: 4, likes: 0, descripcion: "", estrato: 3, transporte: 50, seguridad: 99, contaminacion: 5, servicios: 60, ocio: 30, distanciaUniversidad: 20 },
];

const apartamentos: Apartamento[] = [
  { id: "a1", ownerId: "u", nombre: "Apto Chapi", localidad: "Chapinero", direccion: "", precio: 1700000, habitaciones: 2, area: 50, descripcion: "" },
  { id: "a2", ownerId: "u", nombre: "Apto Suba", localidad: "Suba", zonaId: "99", direccion: "", precio: 1100000, habitaciones: 1, area: 40, descripcion: "" },
];

describe("HU13 — Asistente usa zonas y apartamentos actuales", () => {
  it("caso exitoso: una zona recién creada puede ser recomendada con su apartamento", () => {
    const r = recomendar(["busco algo tranquilo y seguro"], zonas, apartamentos, DEFAULT_PREFERENCES);
    expect(r.tipo).toBe("resultados");
    if (r.tipo !== "resultados") return;
    expect(r.zonas[0].nombre).toBe("Zona Nueva");
    expect(r.zonas[0].apartamentos.map((a) => a.id)).toEqual(["a2"]);
  });

  it("caso exitoso: entiende el presupuesto y descarta zonas más caras", () => {
    const r = recomendar(["algo por menos de 1.300.000 pesos"], zonas, apartamentos, DEFAULT_PREFERENCES);
    if (r.tipo !== "resultados") throw new Error("se esperaban resultados");
    expect(r.zonas.map((z) => z.nombre)).not.toContain("Chapinero");
  });

  it("caso exitoso: si nombra una localidad, solo recomienda ahí", () => {
    const r = recomendar(["quiero vivir en chapinero por favor"], zonas, apartamentos, DEFAULT_PREFERENCES);
    if (r.tipo !== "resultados") throw new Error("se esperaban resultados");
    expect(r.zonas.map((z) => z.nombre)).toEqual(["Chapinero"]);
  });

  it("caso que falla: una consulta corta sin detalles pide aclaración", () => {
    expect(recomendar(["zona linda"], zonas, apartamentos, DEFAULT_PREFERENCES).tipo).toBe("aclarar");
  });

  it("caso que falla: sin zonas registradas no inventa recomendaciones", () => {
    expect(recomendar(["busco algo tranquilo cerca de la universidad"], [], [], DEFAULT_PREFERENCES).tipo).toBe("sinZonas");
  });

  it("interpreta presupuesto en millones y número de habitaciones", () => {
    const it = interpretar("máximo 1,5 millones con 2 habitaciones", zonas);
    expect(it.presupuesto).toBe(1500000);
    expect(it.habitaciones).toBe(2);
  });
});
