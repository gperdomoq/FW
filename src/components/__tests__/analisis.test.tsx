// Pruebas unitarias de R11 — Análisis personalizado (HU26, HU27, HU28 y HU58).
import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@/test-utils/render";
import AnalisisZona from "../AnalisisZona";
import DesgloseAnalisis from "../DesgloseAnalisis";
import AnalisisPrevios from "../AnalisisPrevios";
import CambioAnalisis from "../CambioAnalisis";
import RankingAnalisis from "../RankingAnalisis";
import { calcularConveniencia } from "@/lib/analisis";
import { getAnalisisPrevios, guardarAnalisis, ultimoPorZona, type AnalisisGuardado } from "@/services/analisis";
import { zonasMock } from "@/data/zonas";
import * as store from "@/lib/storage";
import type { Preferences } from "@/lib/storage";
import type { Zona } from "@/services/zonas";
import { responderComoElBack } from "@/test-utils/api-mock";

// El ranking muestra la foto de la mejor zona, pero no usa el mapa.
// Igual se reemplaza por si algún componente hijo lo importa.
jest.mock("@/components/MapaUbicaciones", () => ({ __esModule: true, default: () => <div /> }));

// el cálculo simulado tarda 800 ms
const ESPERA = { timeout: 2000 };

const TODO_IGUAL: Preferences = {
  transporte: 3,
  precio: 3,
  seguridad: 3,
  calidadAire: 3,
  restaurantesOcio: 3,
  serviciosEsenciales: 3,
};

function zona(overrides: Partial<Zona> = {}): Zona {
  return {
    id: "z1",
    nombre: "Zona de prueba",
    localidad: "Chapinero",
    precioPromedio: 800000,
    puntaje: 4,
    likes: 0,
    descripcion: "",
    estrato: 3,
    ...overrides,
  };
}

// usuario con sesión iniciada; si se pasan preferencias, también se guardan
function seedUsuario(preferencias?: Preferences) {
  const user = store.createUser({ name: "Ana Torres", email: "ana@example.com", password: "claveSegura123" });
  store.setSessionUserId(user.id);
  if (preferencias) store.savePreferences(user.id, preferencias);
  return user;
}

function analisis(zonaId: string, total: number, fecha: string): AnalisisGuardado {
  return { id: `${zonaId}-${fecha}`, fecha, zonaId, nombre: zonaId, total, nivel: "medio" };
}

describe("HU26 — Generar análisis de conveniencia", () => {
  it("caso exitoso: una zona con todos los indicadores en 100 y el precio más bajo da 100/100", () => {
    const perfecta = zona({ transporte: 100, seguridad: 100, contaminacion: 0, ocio: 100, servicios: 100 });
    const resultado = calcularConveniencia(perfecta, TODO_IGUAL);

    expect(resultado.total).toBe(100);
    expect(resultado.nivel).toBe("alto");
  });

  it("caso exitoso: con sesión y preferencias, al calcular muestra el puntaje de la zona", async () => {
    seedUsuario(TODO_IGUAL);
    const user = userEvent.setup();
    render(<AnalisisZona zona={zonasMock[0]} />);

    await user.click(await screen.findByTestId("btn-calcular-analisis"));

    const esperado = calcularConveniencia(zonasMock[0], TODO_IGUAL).total;
    expect(await screen.findByTestId("puntaje-total", {}, ESPERA)).toHaveTextContent(`${esperado}/100`);
  });

  it("caso que falla: sin sesión pide iniciar sesión y no deja calcular", async () => {
    render(<AnalisisZona zona={zonasMock[0]} />);

    expect(await screen.findByTestId("aviso-login")).toHaveTextContent("Inicia sesión");
    expect(screen.queryByTestId("btn-calcular-analisis")).not.toBeInTheDocument();
  });

  it("caso que falla: con sesión pero sin poder cargar las preferencias pide configurarlas", async () => {
    seedUsuario();
    const fetchOriginal = global.fetch;
    // el back falla solo en /preferencias/me; lo demás lo atiende la API falsa
    global.fetch = jest.fn(async (entrada: RequestInfo | URL, init?: RequestInit) =>
      String(entrada).includes("/preferencias/me")
        ? ({ ok: false, status: 500, json: async () => ({ message: "Error" }) } as Response)
        : responderComoElBack(entrada, init),
    ) as jest.Mock;

    try {
      render(<AnalisisZona zona={zonasMock[0]} />);

      expect(await screen.findByTestId("aviso-preferencias")).toHaveTextContent("Primero configura tus preferencias");
      expect(screen.queryByTestId("btn-calcular-analisis")).not.toBeInTheDocument();
    } finally {
      global.fetch = fetchOriginal;
    }
  });
});

describe("HU27 — Ver desglose del índice de conveniencia", () => {
  it("caso exitoso: las categorías que más le importan al usuario van primero", () => {
    const prefs: Preferences = { ...TODO_IGUAL, seguridad: 5, precio: 1 };
    const { categorias } = calcularConveniencia(zona(), prefs);

    expect(categorias[0].clave).toBe("seguridad");
    expect(categorias[categorias.length - 1].clave).toBe("precio");
  });

  it("caso exitoso: si a la zona le falta un indicador se usa el valor neutro 50", () => {
    const { categorias } = calcularConveniencia(zona(), TODO_IGUAL);

    expect(categorias.find((c) => c.clave === "transporte")?.valor).toBe(50);
    expect(categorias.find((c) => c.clave === "calidadAire")?.valor).toBe(50);
  });

  it("caso exitoso: el desglose muestra el puntaje y la importancia de cada categoría en texto", () => {
    const resultado = calcularConveniencia(zona({ seguridad: 90 }), { ...TODO_IGUAL, seguridad: 5 });
    render(<DesgloseAnalisis resultado={resultado} />);

    expect(screen.getByText("Seguridad (importancia 5 de 5)")).toBeInTheDocument();
    expect(screen.getByText("90/100")).toBeInTheDocument();
    expect(screen.getAllByRole("definition")).toHaveLength(6);
  });

  it("caso que falla: una zona cara, insegura y contaminada queda en nivel bajo", () => {
    const mala = zona({ precioPromedio: 2500000, transporte: 20, seguridad: 10, contaminacion: 90, ocio: 20, servicios: 20 });
    const resultado = calcularConveniencia(mala, TODO_IGUAL);

    expect(resultado.total).toBeLessThan(50);
    expect(resultado.nivel).toBe("bajo");
  });
});

describe("HU28 — Consultar análisis previos", () => {
  it("caso que falla: si nunca ha calculado, la lista está vacía", async () => {
    render(<AnalisisPrevios userId="u1" version={0} />);

    expect(await screen.findByTestId("previos-vacio")).toHaveTextContent("Todavía no tienes análisis guardados.");
  });

  it("caso exitoso: muestra los análisis guardados del usuario, el más reciente primero", async () => {
    window.localStorage.setItem(
      "convive:analisis:u1",
      JSON.stringify([analisis("Suba", 60, "2026-09-01T10:00:00Z"), analisis("Chapinero", 70, "2026-09-02T10:00:00Z")]),
    );
    render(<AnalisisPrevios userId="u1" version={0} />);

    const items = await screen.findAllByTestId("item-previo");
    expect(items[0]).toHaveTextContent("Chapinero");
    expect(items[1]).toHaveTextContent("Suba");
  });

  it("caso exitoso: ultimoPorZona se queda con el puntaje más reciente de cada zona", () => {
    const lista = [
      analisis("1", 80, "2026-09-03T10:00:00Z"),
      analisis("1", 60, "2026-09-01T10:00:00Z"),
      analisis("2", 50, "2026-09-02T10:00:00Z"),
    ];
    expect(ultimoPorZona(lista)).toEqual({ "1": 80, "2": 50 });
  });

  it("caso exitoso: compara con el análisis anterior (sube / sin cambio)", () => {
    const { rerender } = render(<CambioAnalisis antes={72} ahora={75} />);
    expect(screen.getByTestId("cambio-analisis")).toHaveTextContent("Antes 72, ahora 75 (sube 3)");

    rerender(<CambioAnalisis antes={75} ahora={75} />);
    expect(screen.getByTestId("cambio-analisis")).toHaveTextContent("Igual que en tu análisis anterior (75)");
  });

  it("caso que falla: los análisis de otro usuario no se muestran", async () => {
    guardarAnalisis("otro", [calcularConveniencia(zonasMock[0], TODO_IGUAL)]);

    expect(await getAnalisisPrevios("u1")).toEqual([]);
    expect(await getAnalisisPrevios("otro")).toHaveLength(1);
  });
});

describe("HU58 — Ver ranking de zonas según conveniencia", () => {
  it("caso exitoso: ordena todas las zonas de la más a la menos conveniente y las guarda", async () => {
    const usuario = seedUsuario({ ...TODO_IGUAL, precio: 5 });
    const user = userEvent.setup();
    render(<RankingAnalisis />);

    await user.click(await screen.findByTestId("btn-calcular-analisis"));

    const items = await screen.findAllByTestId("item-ranking", {}, ESPERA);
    expect(items).toHaveLength(zonasMock.length);
    const totales = items.map((i) => Number(i.textContent!.match(/(\d+)\/100/)![1]));
    expect([...totales].sort((a, b) => b - a)).toEqual(totales);
    expect(await getAnalisisPrevios(usuario.id)).toHaveLength(zonasMock.length);
  });

  it("caso que falla: sin sesión muestra el aviso de iniciar sesión", async () => {
    render(<RankingAnalisis />);

    expect(await screen.findByTestId("aviso-login")).toBeInTheDocument();
  });

  it("caso que falla: si no hay zonas avisa que no hay nada para analizar", async () => {
    window.localStorage.setItem("convive:zonas", "[]");
    seedUsuario(TODO_IGUAL);
    render(<RankingAnalisis />);

    expect(await screen.findByText("No hay zonas para analizar. Crea una zona o sincroniza los datos geográficos.")).toBeInTheDocument();
  });

  it("caso que falla: si cancela el cálculo no aparece el ranking ni se guarda nada", async () => {
    const usuario = seedUsuario(TODO_IGUAL);
    const user = userEvent.setup();
    render(<RankingAnalisis />);

    await user.click(await screen.findByTestId("btn-calcular-analisis"));
    await user.click(screen.getByTestId("btn-cancelar-analisis"));

    // se espera más de 800 ms para confirmar que el cálculo no terminó
    await new Promise((r) => setTimeout(r, 1000));
    expect(screen.queryAllByTestId("item-ranking")).toHaveLength(0);
    await waitFor(async () => expect(await getAnalisisPrevios(usuario.id)).toEqual([]));
  });
});
