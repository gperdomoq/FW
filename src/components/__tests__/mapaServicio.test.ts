// Pruebas del servicio del mapa (R07): qué le pide al back y cómo mapea
// lo que recibe. El filtrado en sí lo prueba el back.
import { MINIMOS_VACIOS } from "@/lib/busquedaZonas";
import { buscarZonasMapa, type FiltrosMapa } from "@/services/mapa";

const SIN_FILTROS: FiltrosMapa = {
  estrato: "",
  precioMax: "",
  minimos: MINIMOS_VACIOS,
  lugar: null,
  radioKm: "3",
};

const ZONA_API = {
  id: 1,
  nombre: "Chapinero",
  localidad: "Chapinero",
  estrato: 4,
  precioPromedio: 1800000,
  descripcion: "Zona universitaria.",
  lat: 4.632,
  lng: -74.063,
  imagen: null,
  transporte: 91,
  contaminacion: 77,
  servicios: 100,
  distanciaUniversidad: 97,
  seguridad: 46,
  ocio: 59,
  actualizadoEn: "2026-11-27T15:00:00.000Z",
  distanciaKm: null,
};

// guarda la dirección que pidió el servicio y responde lo que le digamos
function responderCon(cuerpo: unknown, status = 200) {
  const fetchFalso = jest.fn(async () => ({
    ok: status < 400,
    status,
    json: async () => cuerpo,
  })) as jest.Mock;
  global.fetch = fetchFalso as unknown as typeof fetch;
  return fetchFalso;
}

function urlPedida(fetchFalso: jest.Mock): string {
  return String(fetchFalso.mock.calls[0][0]);
}

describe("servicio del mapa", () => {
  const fetchOriginal = global.fetch;
  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  it("sin filtros pide la lista completa, sin parámetros", async () => {
    const fetchFalso = responderCon([ZONA_API]);

    await buscarZonasMapa(SIN_FILTROS);

    expect(urlPedida(fetchFalso)).toBe("http://localhost:8080/mapa/zonas");
  });

  it("manda el estrato, el precio y los mínimos con los nombres del back", async () => {
    const fetchFalso = responderCon([]);

    await buscarZonasMapa({
      ...SIN_FILTROS,
      estrato: "4",
      precioMax: "1600000",
      minimos: { ...MINIMOS_VACIOS, seguridad: "60", calidadAire: "80" },
    });

    const url = urlPedida(fetchFalso);
    expect(url).toContain("estrato=4");
    expect(url).toContain("precioMax=1600000");
    expect(url).toContain("minSeguridad=60");
    expect(url).toContain("minCalidadAire=80");
    // los que quedaron vacíos no viajan
    expect(url).not.toContain("minTransporte");
  });

  it("con un lugar manda la ubicación y el radio", async () => {
    const fetchFalso = responderCon([]);

    await buscarZonasMapa({
      ...SIN_FILTROS,
      lugar: { nombre: "Uniandes", lat: 4.6015, lng: -74.066 },
      radioKm: "2",
    });

    const url = urlPedida(fetchFalso);
    expect(url).toContain("lat=4.6015");
    expect(url).toContain("lng=-74.066");
    expect(url).toContain("radioKm=2");
  });

  it("convierte el id a texto y los null en undefined", async () => {
    responderCon([{ ...ZONA_API, imagen: null, ocio: null, distanciaKm: 1.4 }]);

    const [zona] = await buscarZonasMapa(SIN_FILTROS);

    expect(zona.id).toBe("1");
    expect(zona.imagen).toBeUndefined();
    expect(zona.ocio).toBeUndefined();
    expect(zona.distanciaKm).toBe(1.4);
    expect(zona.transporte).toBe(91);
  });

  it("si la API responde con error, avisa con el mensaje que mandó", async () => {
    responderCon({ message: "El lugar está fuera de Bogotá" }, 400);

    await expect(buscarZonasMapa(SIN_FILTROS)).rejects.toThrow(
      "El lugar está fuera de Bogotá",
    );
  });
});
