// Pruebas unitarias de R04 - Gestión de localidades/zonas (HU16 a HU19).
import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@/test-utils/render";
import { mockPush } from "@/test-utils/navigation";
import ListaZonas from "../ListaZonas";
import ZonaForm, { zonaFormVacio, type ZonaFormData } from "../ZonaForm";
import AccionesZona from "../AccionesZona";
import { createZona, getZonas, updateZona, type Zona } from "@/services/zonas";
import { MINIMOS_VACIOS, type CriteriosBusquedaZonas } from "@/lib/busquedaZonas";


jest.mock("@/components/MapaUbicaciones", () => ({
  __esModule: true,
  default: () => <div data-cy="mapa-falso" />,
}));

const CRITERIOS_VACIOS: CriteriosBusquedaZonas = {
  texto: "",
  localidad: "",
  estrato: "",
  precioMax: null,
  minimos: MINIMOS_VACIOS,
  orden: "relevancia",
};

const ZONA_NUEVA = {
  nombre: "Ciudad Salitre",
  localidad: "Fontibón",
  precioPromedio: 1300000,
  estrato: 4,
  descripcion: "Zona residencial cerca de centros comerciales.",
  puntaje: 0,
};

// llena el formulario de zona con datos válidos
async function llenarFormulario(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Nombre"), ZONA_NUEVA.nombre);
  await user.selectOptions(screen.getByLabelText("Localidad"), ZONA_NUEVA.localidad);
  await user.type(screen.getByLabelText("Arriendo promedio (COP)"), "1300000");
  await user.type(screen.getByLabelText("Descripción"), ZONA_NUEVA.descripcion);
}

function renderFormulario(onGuardar: (data: ZonaFormData) => Promise<void>, valores = zonaFormVacio) {
  render(
    <ZonaForm
      titulo="Nueva zona"
      textoBoton="Crear zona"
      textoEnviando="Creando..."
      valoresIniciales={valores}
      onGuardar={onGuardar}
    />,
  );
}

describe("HU16 — Listar zonas", () => {
  it("caso exitoso: sin datos guardados muestra las 20 zonas de ejemplo", async () => {
    render(<ListaZonas locale="es" criterios={CRITERIOS_VACIOS} />);

    // cada tarjeta de zona tiene un link "Ver en mapa"
    expect(await screen.findAllByRole("link", { name: "Ver en mapa" })).toHaveLength(20);
    expect(screen.getByRole("link", { name: "Chapinero" })).toBeInTheDocument();
  });

  it("caso exitoso: filtrar por localidad pide al back solo las zonas de esa localidad", async () => {
    render(<ListaZonas locale="es" criterios={{ ...CRITERIOS_VACIOS, localidad: "Chapinero" }} />);

    expect(await screen.findByRole("link", { name: "Chapinero" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Ver en mapa" }).length).toBeLessThan(20);
    const urls = (global.fetch as jest.Mock).mock.calls.map((c) => String(c[0]));
    expect(urls.some((u) => u.includes("/zonas?") && u.includes("localidad=Chapinero"))).toBe(true);
  });

  it("caso que falla: una búsqueda sin coincidencias muestra el mensaje de vacío", async () => {
    render(<ListaZonas locale="es" criterios={{ ...CRITERIOS_VACIOS, texto: "zona que no existe" }} />);

    expect(await screen.findByTestId("zonas-vacio")).toHaveTextContent("No encontramos zonas con esa búsqueda.");
    expect(screen.queryByRole("link", { name: "Ver en mapa" })).not.toBeInTheDocument();
  });
  it("caso que falla: si el back no responde muestra el error de carga", async () => {
    (global.fetch as jest.Mock).mockRejectedValueOnce(new Error("sin conexión"));
    render(<ListaZonas locale="es" criterios={CRITERIOS_VACIOS} />);

    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudieron cargar las zonas.");
  });
});

describe("HU17 — Crear zona", () => {
  it("caso exitoso: con datos válidos llama a onGuardar con lo que se escribió", async () => {
    const onGuardar = jest.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderFormulario(onGuardar);

    await llenarFormulario(user);
    await user.click(screen.getByRole("button", { name: "Crear zona" }));

    expect(onGuardar).toHaveBeenCalledTimes(1);
    expect(onGuardar.mock.calls[0][0]).toMatchObject({ nombre: "Ciudad Salitre", localidad: "Fontibón" });
  });

  it("caso que falla: con el formulario vacío muestra errores y no guarda", async () => {
    const onGuardar = jest.fn();
    const user = userEvent.setup();
    renderFormulario(onGuardar);

    await user.click(screen.getByRole("button", { name: "Crear zona" }));

    expect(screen.getAllByText("Este campo es obligatorio")).toHaveLength(2); // nombre y precio
    expect(screen.getByTestId("error-localidad")).toHaveTextContent("Selecciona una de las localidades de Bogotá de la lista");
    expect(onGuardar).not.toHaveBeenCalled();
  });

  it("caso que falla: si el nombre ya existe, muestra el error de nombre duplicado", async () => {
    const user = userEvent.setup();
    // onGuardar real: intenta crear "Chapinero", que ya está en los datos
    renderFormulario(async (data) => {
      await createZona({ ...ZONA_NUEVA, nombre: data.nombre });
    });

    await llenarFormulario(user);
    await user.clear(screen.getByLabelText("Nombre"));
    await user.type(screen.getByLabelText("Nombre"), "chapinero");
    await user.click(screen.getByRole("button", { name: "Crear zona" }));

    expect(await screen.findByTestId("error-submit-zona")).toHaveTextContent(
      "Ya existe una zona con ese nombre. Usa un nombre diferente.",
    );
  });

  it("caso exitoso: el servicio guarda la zona con id nuevo y 0 likes", async () => {
    const creada = await createZona(ZONA_NUEVA);

    expect(creada.likes).toBe(0);
    expect((await getZonas()).some((z) => z.id === creada.id)).toBe(true);
  });
});

describe("HU18 — Editar zona", () => {
  const VALORES_CHAPINERO: ZonaFormData = {
    nombre: "Chapinero",
    localidad: "Chapinero",
    precioPromedio: "1800000",
    estrato: "4",
    descripcion: "Zona universitaria con muchos restaurantes y buen transporte.",
  };

  it("caso exitoso: el formulario arranca con los datos actuales de la zona", () => {
    renderFormulario(jest.fn(), VALORES_CHAPINERO);

    expect(screen.getByLabelText("Nombre")).toHaveValue("Chapinero");
    expect(screen.getByLabelText("Arriendo promedio (COP)")).toHaveValue(1800000);
  });

  it("caso exitoso: updateZona cambia solo el campo editado", async () => {
    await updateZona("1", { precioPromedio: 1900000 });
    const zona = (await getZonas()).find((z) => z.id === "1");

    expect(zona?.precioPromedio).toBe(1900000);
    expect(zona?.nombre).toBe("Chapinero");
  });

  it("caso que falla: un precio negativo muestra error y no guarda", async () => {
    const onGuardar = jest.fn();
    const user = userEvent.setup();
    renderFormulario(onGuardar, VALORES_CHAPINERO);

    await user.clear(screen.getByLabelText("Arriendo promedio (COP)"));
    await user.type(screen.getByLabelText("Arriendo promedio (COP)"), "-5");
    await user.click(screen.getByRole("button", { name: "Crear zona" }));

    expect(screen.getByText("Debe ser un número mayor que 0")).toBeInTheDocument();
    expect(onGuardar).not.toHaveBeenCalled();
  });

  it("caso que falla: no deja renombrar una zona con el nombre de otra", async () => {
    await expect(updateZona("1", { nombre: "Teusaquillo" })).rejects.toThrow("nombreDuplicado");
  });
});

describe("HU19 — Eliminar zona", () => {
  async function zonaChapinero(): Promise<Zona> {
    return (await getZonas()).find((z) => z.id === "1")!;
  }

  it("caso exitoso: al confirmar, borra la zona y vuelve al listado", async () => {
    const user = userEvent.setup();
    render(<AccionesZona zona={await zonaChapinero()} />);

    await user.click(screen.getByRole("button", { name: "Eliminar la zona Chapinero" }));
    await user.click(screen.getByTestId("btn-confirmar"));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/es/zonas?eliminada=Chapinero"));
    expect((await getZonas()).some((z) => z.id === "1")).toBe(false);
  });

  it("caso exitoso: antes de borrar pide confirmación", async () => {
    const user = userEvent.setup();
    render(<AccionesZona zona={await zonaChapinero()} />);

    await user.click(screen.getByRole("button", { name: "Eliminar la zona Chapinero" }));

    expect(screen.getByRole("dialog", { name: "¿Eliminar la zona Chapinero?" })).toBeInTheDocument();
  });

  it("caso que falla: si cancela, la zona no se borra", async () => {
    const user = userEvent.setup();
    render(<AccionesZona zona={await zonaChapinero()} />);

    await user.click(screen.getByRole("button", { name: "Eliminar la zona Chapinero" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
    expect((await getZonas()).some((z) => z.id === "1")).toBe(true);
  });

  it("caso que falla: si el borrado falla, muestra un error", async () => {
    const user = userEvent.setup();
    render(<AccionesZona zona={await zonaChapinero()} />);
    // se simula que localStorage no deja guardar
    const setItem = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("lleno");
    });

    await user.click(screen.getByRole("button", { name: "Eliminar la zona Chapinero" }));
    await user.click(screen.getByTestId("btn-confirmar"));

    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo eliminar la zona. Intenta de nuevo.");
    setItem.mockRestore();
  });
});

