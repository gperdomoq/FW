// Pruebas unitarias de R07 — Búsqueda mediante mapa (HU23, HU24, HU25 y HU57).
import userEvent from "@testing-library/user-event";
import { render, screen, within, waitFor } from "@/test-utils/render";
import BuscarMapa from "../BuscarMapa";
import { zonasMock } from "@/data/zonas";
import { distanciaKm } from "@/lib/distancia";
import { coordenadas } from "@/hooks/useFiltrosMapa";
import { buscarLugar } from "@/services/lugares";
import * as store from "@/lib/storage";
import { responderComoElBack } from "@/test-utils/api-mock";

type PuntoFalso = { id: string; nombre: string };

// Leaflet no funciona en jsdom. El mapa falso dibuja un botón por cada punto
// (como si fuera el pin) y dos botones para simular clics en el mapa.
jest.mock("@/components/MapaUbicaciones", () => ({
  __esModule: true,
  default: ({
    puntos,
    onSelect,
    onPick,
  }: {
    puntos: PuntoFalso[];
    onSelect?: (id: string) => void;
    onPick?: (lat: number, lng: number) => void;
  }) => (
    <div data-cy="mapa-falso">
      {puntos.map((p) => (
        <button key={p.id} type="button" data-cy="pin" onClick={() => onSelect?.(p.id)}>
          {p.nombre}
        </button>
      ))}
      {onPick && (
        <>
          <button type="button" data-cy="clic-dentro" onClick={() => onPick(4.6015, -74.066)} />
          <button type="button" data-cy="clic-fuera" onClick={() => onPick(6.25, -75.56)} />
        </>
      )}
    </div>
  ),
}));

function seedUsuarioLogueado() {
  const user = store.createUser({ name: "Ana Torres", email: "ana@example.com", password: "claveSegura123" });
  store.setSessionUserId(user.id);
  return user;
}

describe("HU23 — Explorar zonas en el mapa", () => {
  it("caso exitoso: muestra todas las zonas en el mapa y en la lista", async () => {
    render(<BuscarMapa />);

    expect(await screen.findAllByTestId("item-zona-mapa")).toHaveLength(zonasMock.length);
    expect(within(screen.getByTestId("mapa-falso")).getAllByTestId("pin")).toHaveLength(zonasMock.length);
  });

  it("caso exitoso: con ?zona=ID la zona llega ya seleccionada", async () => {
    render(<BuscarMapa zonaInicial="3" />);

    expect(await screen.findByTestId("link-ver-zona")).toHaveTextContent("Ver detalle de Teusaquillo");
  });

  it("caso que falla: si las zonas no se pueden leer muestra un error", async () => {
    // datos dañados en localStorage: JSON.parse falla dentro de getZonas
    window.localStorage.setItem("convive:zonas", "{dañado");
    render(<BuscarMapa />);

    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo cargar el mapa.");
  });
  it("caso exitoso: una zona sin coordenadas se ubica en el centro de su localidad", () => {
    const conCoordenadas = zonasMock[0];
    const sinCoordenadas = { ...zonasMock[0], lat: undefined, lng: undefined, localidad: "Suba" };

    expect(coordenadas(conCoordenadas)).toEqual([conCoordenadas.lat, conCoordenadas.lng]);
    expect(coordenadas(sinCoordenadas)).not.toEqual([conCoordenadas.lat, conCoordenadas.lng]);
    expect(coordenadas(sinCoordenadas)).not.toEqual([4.625, -74.075]); // no cae en el centro genérico
  });
});

describe("HU24 — Seleccionar zona desde el mapa", () => {
  it("caso que falla: si no ha elegido zona, el panel lo indica", async () => {
    render(<BuscarMapa />);

    expect(await screen.findByText("Aún no has seleccionado ninguna zona.")).toBeInTheDocument();
    expect(screen.queryByTestId("link-ver-zona")).not.toBeInTheDocument();
  });

  it("caso exitoso: al elegir una zona en la lista muestra su resumen", async () => {
    const user = userEvent.setup();
    render(<BuscarMapa />);

    const items = await screen.findAllByTestId("item-zona-mapa");
    await user.click(items[0]);

    expect(items[0]).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("link-ver-zona")).toHaveAttribute("href", "/es/zonas/1");
  });

  it("caso exitoso: al hacer clic en el pin del mapa también se selecciona", async () => {
    const user = userEvent.setup();
    render(<BuscarMapa />);

    const pines = within(await screen.findByTestId("mapa-falso")).getAllByTestId("pin");
    await user.click(pines.find((p) => p.textContent === "Suba")!);

    expect(screen.getByTestId("link-ver-zona")).toHaveTextContent("Ver detalle de Suba");
  });

  it("caso exitoso: con sesión iniciada, la zona vista queda en el historial", async () => {
    const usuario = seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<BuscarMapa />);

    const items = await screen.findAllByTestId("item-zona-mapa");
    await user.click(items[0]);

    await waitFor(() =>
      expect(store.getHistory(usuario.id)[0]?.label).toBe("Zona vista en el mapa: Chapinero"),
    );

  });
});

describe("HU25 — Filtrar zonas en el mapa", () => {
  it("caso exitoso: el filtro de estrato deja solo las zonas de ese estrato", async () => {
    const user = userEvent.setup();
    render(<BuscarMapa />);
    await screen.findAllByTestId("item-zona-mapa");

    await user.selectOptions(screen.getByLabelText("Estrato"), "4");

    const items = screen.getAllByTestId("item-zona-mapa");
    expect(items).toHaveLength(zonasMock.filter((z) => z.estrato === 4).length);
    items.forEach((i) => expect(i).toHaveTextContent("Estrato 4"));
  });

  it("caso exitoso: pedir transporte muy bueno deja solo zonas con 80 o más", async () => {
    const user = userEvent.setup();
    render(<BuscarMapa />);
    await screen.findAllByTestId("item-zona-mapa");

    await user.selectOptions(screen.getByTestId("filtro-transporte"), "80");

    const esperadas = zonasMock.filter((z) => (z.transporte ?? 0) >= 80);
    expect(screen.getAllByTestId("item-zona-mapa")).toHaveLength(esperadas.length);
  });

  it("caso que falla: un precio máximo muy bajo no deja ninguna zona", async () => {
    const user = userEvent.setup();
    render(<BuscarMapa />);
    await screen.findAllByTestId("item-zona-mapa");

    await user.type(screen.getByTestId("filtro-precio"), "300000");

    expect(screen.getByTestId("mapa-vacio")).toBeInTheDocument();
    expect(screen.queryAllByTestId("item-zona-mapa")).toHaveLength(0);
  });

  it("caso exitoso: limpiar filtros vuelve a mostrar todas las zonas", async () => {
    const user = userEvent.setup();
    render(<BuscarMapa />);
    await screen.findAllByTestId("item-zona-mapa");

    await user.selectOptions(screen.getByLabelText("Estrato"), "1");
    await user.click(screen.getByTestId("btn-limpiar-filtros"));

    expect(screen.getAllByTestId("item-zona-mapa")).toHaveLength(zonasMock.length);
  });
});

describe("HU57 — Buscar zonas cerca de un lugar", () => {
  // en algunas pruebas se reemplaza fetch (Nominatim) por uno falso; aquí se devuelve el original
  const fetchOriginal = global.fetch;
  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  it("caso exitoso: distanciaKm da 0 para el mismo punto y ~3 km entre Uniandes y la Javeriana", () => {
    expect(distanciaKm(4.6015, -74.066, 4.6015, -74.066)).toBe(0);
    expect(distanciaKm(4.6015, -74.066, 4.628, -74.0645)).toBeCloseTo(2.95, 1);
  });

  it("caso exitoso: con un lugar frecuente y 1 km solo quedan las zonas cercanas, de la más cercana a la más lejana", async () => {
    const user = userEvent.setup();
    render(<BuscarMapa />);
    await screen.findAllByTestId("item-zona-mapa");

    await user.selectOptions(screen.getByTestId("lugar-frecuente"), "Universidad Nacional de Colombia");
    await user.selectOptions(screen.getByTestId("radio-km"), "1");

    // el back responde la lista filtrada: hay que esperar la respuesta
    const distancias = (await screen.findAllByTestId("distancia-zona")).map((d) =>
      Number(d.textContent!.match(/[\d.]+/)![0]),
    );
    expect(distancias.length).toBeGreaterThan(0);
    distancias.forEach((km) => expect(km).toBeLessThanOrEqual(1));
    expect([...distancias].sort((a, b) => a - b)).toEqual(distancias);
    expect(screen.getByTestId("lugar-elegido")).toHaveTextContent("Universidad Nacional de Colombia");
  });

  it("caso que falla: una dirección que no existe en Bogotá muestra el aviso", async () => {
    // solo se reemplaza la respuesta de Nominatim; el resto lo sigue atendiendo la API falsa
    global.fetch = jest.fn(async (entrada: RequestInfo | URL) =>
      String(entrada).includes("nominatim")
        ? ({ ok: true, status: 200, json: async () => [] } as Response)
        : responderComoElBack(entrada),
    ) as jest.Mock;
    const user = userEvent.setup();
    render(<BuscarMapa />);
    await screen.findAllByTestId("item-zona-mapa");

    await user.type(screen.getByTestId("input-buscar-lugar"), "lugar inventado 123");
    await user.click(screen.getByTestId("btn-buscar-lugar"));

    expect(await screen.findByTestId("sin-lugares")).toHaveTextContent("No encontramos ese lugar en Bogotá.");
  });

  it("caso que falla: un punto fuera de Bogotá en el mapa no se acepta", async () => {
    const user = userEvent.setup();
    render(<BuscarMapa />);
    await screen.findAllByTestId("item-zona-mapa");

    await user.click(screen.getByTestId("btn-elegir-en-mapa"));
    await user.click(screen.getByTestId("clic-fuera"));

    expect(screen.getByText("Ese punto está fuera de Bogotá. Haz clic dentro de la ciudad.")).toBeInTheDocument();
    expect(screen.queryByTestId("lugar-elegido")).not.toBeInTheDocument();
  });

  it("caso exitoso: buscarLugar deja el nombre corto y convierte lat/lon a números", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ display_name: "Museo Nacional, Carrera 7, Bogotá, Colombia", lat: "4.615", lon: "-74.068" }],
    }) as jest.Mock;

    expect(await buscarLugar("Museo Nacional")).toEqual([{ nombre: "Museo Nacional, Carrera 7", lat: 4.615, lng: -74.068 }]);
  });
});
