// Pruebas unitarias de R05 — Actualización de información geográfica (HU20 a HU22).
import userEvent from "@testing-library/user-event";
import { act, render, screen, within } from "@/test-utils/render";
import IndicadoresForm, { type IndicadoresData } from "../IndicadoresForm";
import ProgramacionSync from "../ProgramacionSync";
import PanelDatos from "../PanelDatos";
import { proximaEjecucion } from "@/lib/programacion";
import { getActualizaciones, getProgramacion, registrarActualizacion } from "@/services/datos";
import { getZonas } from "@/services/zonas";

const INDICADORES_VALIDOS: IndicadoresData = {
  transporte: "80",
  contaminacion: "40",
  seguridad: "70",
  servicios: "90",
  ocio: "85",
  distanciaUniversidad: "60",
};

describe("HU20 — Actualizar información geográfica manualmente", () => {
  it("caso exitoso: con valores entre 0 y 100 llama a onGuardar con los datos", async () => {
    const onGuardar = jest.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<IndicadoresForm nombreZona="Chapinero" valoresIniciales={INDICADORES_VALIDOS} onGuardar={onGuardar} />);

    await user.clear(screen.getByLabelText("Transporte"));
    await user.type(screen.getByLabelText("Transporte"), "95");
    await user.click(screen.getByRole("button", { name: "Guardar indicadores" }));

    expect(onGuardar).toHaveBeenCalledWith({ ...INDICADORES_VALIDOS, transporte: "95" });
  });

  it("caso que falla: un valor mayor a 100 muestra error y no guarda", async () => {
    const onGuardar = jest.fn();
    const user = userEvent.setup();
    render(<IndicadoresForm nombreZona="Chapinero" valoresIniciales={INDICADORES_VALIDOS} onGuardar={onGuardar} />);

    await user.clear(screen.getByLabelText("Seguridad"));
    await user.type(screen.getByLabelText("Seguridad"), "150");
    await user.click(screen.getByRole("button", { name: "Guardar indicadores" }));

    expect(screen.getByText("Debe ser un número entero entre 0 y 100")).toBeInTheDocument();
    expect(onGuardar).not.toHaveBeenCalled();
  });

  it("caso que falla: un campo vacío es obligatorio", async () => {
    const onGuardar = jest.fn();
    const user = userEvent.setup();
    render(<IndicadoresForm nombreZona="Chapinero" valoresIniciales={INDICADORES_VALIDOS} onGuardar={onGuardar} />);

    await user.clear(screen.getByLabelText("Restaurantes y ocio"));
    await user.click(screen.getByRole("button", { name: "Guardar indicadores" }));

    expect(screen.getByText("Este campo es obligatorio")).toBeInTheDocument();
    expect(onGuardar).not.toHaveBeenCalled();
  });

  it("caso que falla: si guardar falla, muestra un mensaje de error", async () => {
    const onGuardar = jest.fn().mockRejectedValue(new Error("falló"));
    const user = userEvent.setup();
    render(<IndicadoresForm nombreZona="Chapinero" valoresIniciales={INDICADORES_VALIDOS} onGuardar={onGuardar} />);

    await user.click(screen.getByRole("button", { name: "Guardar indicadores" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudieron guardar los indicadores. Intenta de nuevo.");
  });
});

describe("HU21 — Configurar actualización automática", () => {
  // lunes 28 de septiembre de 2026, 10:00 (hora local)
  const AHORA = new Date(2026, 8, 28, 10, 0);

  it("caso exitoso: si la hora de hoy no ha pasado, la próxima ejecución es hoy", () => {
    const proxima = proximaEjecucion({ activa: true, frecuencia: "diaria", hora: "22:30" }, AHORA);
    expect(proxima).toEqual(new Date(2026, 8, 28, 22, 30));
  });

  it("caso exitoso: si la hora ya pasó, se corre un periodo (semanal = +7 días)", () => {
    const proxima = proximaEjecucion({ activa: true, frecuencia: "semanal", hora: "03:00" }, AHORA);
    expect(proxima).toEqual(new Date(2026, 9, 5, 3, 0));
  });

  it("caso que falla: si la programación está desactivada no hay próxima ejecución", () => {
    expect(proximaEjecucion({ activa: false, frecuencia: "diaria", hora: "03:00" }, AHORA)).toBeNull();
  });

  it("caso exitoso: al activarla y guardar, se guarda la programación elegida", async () => {
    const user = userEvent.setup();
    render(<ProgramacionSync />);
    // espera a que cargue la programación guardada
    await screen.findByText("La actualización automática está desactivada.");

    await user.click(screen.getByRole("checkbox", { name: "Activar la actualización automática" }));
    await user.selectOptions(screen.getByLabelText("Frecuencia"), "diaria");
    await user.click(screen.getByRole("button", { name: "Guardar programación" }));

    expect(await screen.findByText("Programación guardada.")).toBeInTheDocument();
    expect(await getProgramacion()).toEqual({ activa: true, frecuencia: "diaria", hora: "03:00" });
  });

  it("caso que falla: con la programación desactivada no se pueden cambiar frecuencia ni hora", async () => {
    render(<ProgramacionSync />);
    await screen.findByText("La actualización automática está desactivada.");

    expect(screen.getByLabelText("Frecuencia")).toBeDisabled();
    expect(screen.getByLabelText("Hora")).toBeDisabled();
  });
});

describe("HU22 — Consultar historial de actualizaciones", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("caso que falla: sin actualizaciones muestra que el registro está vacío", async () => {
    render(<PanelDatos />);

    expect(await screen.findByTestId("registro-vacio")).toHaveTextContent("Todavía no hay actualizaciones registradas.");
  });

  it("caso exitoso: muestra las actualizaciones registradas, la más reciente primero", async () => {
    jest.useFakeTimers({ now: new Date("2026-09-01T10:00:00Z") });
    await registrarActualizacion({ tipo: "manual", estado: "completado", detalle: "Chapinero" });
    jest.setSystemTime(new Date("2026-09-02T10:00:00Z"));
    await registrarActualizacion({ tipo: "manual", estado: "completado", detalle: "Suba" });
    jest.useRealTimers();

    render(<PanelDatos />);

    const items = await screen.findAllByTestId("item-registro");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Suba");
    expect(items[1]).toHaveTextContent("Chapinero");
  });

  it("caso exitoso: una sincronización completa queda en el registro y actualiza las zonas", async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<PanelDatos />);

    await user.click(await screen.findByTestId("btn-sincronizar"));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Sincronizar" }));
    // 6 fuentes × 700 ms
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });

    expect(await screen.findByText("Completado: los datos de todas las zonas se actualizaron.")).toBeInTheDocument();
    const registro = await getActualizaciones();
    expect(registro[0]).toMatchObject({ tipo: "automatica", estado: "completado", detalle: "20" });
    expect((await getZonas())[0].actualizadoEn).not.toBe("2026-09-01T15:00:00.000Z");
  });

  it("caso que falla: si se cancela la sincronización, queda registrada como cancelada", async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<PanelDatos />);

    await user.click(await screen.findByTestId("btn-sincronizar"));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Sincronizar" }));
    await user.click(screen.getByTestId("btn-cancelar-sync"));

    expect(await screen.findByText("Cancelada: no se actualizó ninguna zona.")).toBeInTheDocument();
    expect((await getActualizaciones())[0]).toMatchObject({ tipo: "automatica", estado: "cancelado" });
    // las zonas conservan su fecha anterior
    expect((await getZonas())[0].actualizadoEn).toBe("2026-09-01T15:00:00.000Z");
  });
});
