import { simularApiVivienda } from "@/test-utils/api-vivienda";
beforeEach(() => simularApiVivienda(() => mockUser?.id ?? ""));
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ApartamentosPage from "@/app/[locale]/apartamentos/page";
import PublicarApartamento from "@/app/[locale]/apartamentos/nuevo/page";
import { mockPush } from "@/test-utils/navigation";
import FormApartamento from "@/components/FormApartamento";
import { createUser, getApartamentos, saveApartamento, type User } from "@/lib/storage";
import FotoApartamento from "./FotoApartamento";
import { fireEvent } from "@testing-library/react";
import { getZonas } from "@/services/zonas";

let mockUser: User | null = null;
jest.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: mockUser, loading: false }) }));
jest.mock("@/components/MapaUbicaciones", () => ({ __esModule: true, default: () => <div data-cy="location-map" /> }));
beforeAll(() => { Element.prototype.scrollIntoView = jest.fn(); });
beforeEach(() => { mockUser = createUser({ name: "Martín", email: "martin@example.com", password: "test12345" }); });
const cards = () => screen.queryAllByTestId("apartment-card");
const ownApartment = () => saveApartamento({ ownerId: mockUser!.id, nombre: "Apartamento Galerías", localidad: "Teusaquillo", direccion: "Calle 53 #24-10, Bogotá", precio: 1450000, habitaciones: 2, area: 52, descripcion: "Cerca del parque" });

describe("HU43 — Buscar apartamentos con filtros", () => {
  it("busca una dirección de Bogotá", async () => {
    render(<ApartamentosPage />);
    await screen.findAllByTestId("apartment-card");
    await userEvent.type(screen.getByTestId("filter-texto"), "Calle 45");
    expect(cards()).toHaveLength(1);
    expect(cards()[0]).toHaveTextContent("Chapinero");
  });
  it("combina dirección, presupuesto, habitaciones y área", async () => {
    render(<ApartamentosPage />);
    await screen.findAllByTestId("apartment-card");
    await userEvent.type(screen.getByTestId("filter-texto"), "Calle 53");
    await userEvent.type(screen.getByTestId("filter-precio"), "1600000");
    await userEvent.type(screen.getByTestId("filter-habitaciones"), "2");
    await userEvent.type(screen.getByTestId("filter-area"), "60");
    expect(cards()).toHaveLength(1);
    expect(cards()[0]).toHaveTextContent("Teusaquillo");
  });
  it("muestra vacío para una búsqueda sin resultados", async () => {
    render(<ApartamentosPage />);
    await screen.findAllByTestId("apartment-card");
    await userEvent.type(screen.getByTestId("filter-texto"), "inexistente");
    expect(cards()).toHaveLength(0);
    expect(screen.getByText(/No hay apartamentos para esta búsqueda/i)).toBeInTheDocument();
  });
  it("restablece resultados al limpiar el filtro", async () => {
    render(<ApartamentosPage />);
    await screen.findAllByTestId("apartment-card");
    await userEvent.type(screen.getByTestId("filter-texto"), "Calle 45");
    await userEvent.clear(screen.getByTestId("filter-texto"));
    expect(cards()).toHaveLength(20);
  });
});

describe("HU46 — Publicar apartamento con foto", () => {
  it("muestra errores individuales sin enviar un formulario vacío", async () => {
    const save = jest.fn();
    render(<FormApartamento zonas={[]} onSave={save} onCancel={jest.fn()} />);
    await userEvent.click(screen.getByTestId("submit-apartment"));
    expect(screen.getByTestId("error-nombre")).toBeVisible();
    expect(screen.getByTestId("error-direccion")).toBeVisible();
    expect(screen.getByTestId("error-precio")).toBeVisible();
    expect(save).not.toHaveBeenCalled();
  });
  it("rechaza precios negativos y habitaciones fraccionarias", async () => {
    const save = jest.fn();
    render(<FormApartamento apartamento={ownApartment()} zonas={[]} onSave={save} onCancel={jest.fn()} />);
    await userEvent.clear(screen.getByTestId("input-precio"));
    await userEvent.type(screen.getByTestId("input-precio"), "-1");
    await userEvent.clear(screen.getByTestId("input-habitaciones"));
    await userEvent.type(screen.getByTestId("input-habitaciones"), "1.5");
    await userEvent.click(screen.getByTestId("submit-apartment"));
    expect(screen.getByTestId("error-precio")).toBeVisible();
    expect(screen.getByTestId("error-habitaciones")).toBeVisible();
    expect(save).not.toHaveBeenCalled();
  });
  it("publica y muestra una ubicación de Bogotá sin recargar", async () => {
    render(<PublicarApartamento />);
    for (const [field, value] of Object.entries({ nombre: "Apartamento Galerías", localidad: "Teusaquillo", direccion: "Calle 53 #24-10, Bogotá", precio: "1450000", area: "52", descripcion: "Cerca del parque", imagen: "https://example.com/galerias.jpg" })) {
      await userEvent.type(screen.getByTestId(`input-${field}`), value);
    }
    await userEvent.click(screen.getByTestId("submit-apartment"));
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith(expect.stringMatching(/^\/es\/apartamentos\//)));
    expect(getApartamentos().find(a => a.nombre === "Apartamento Galerías")?.ownerId).toBe(mockUser!.id);

    expect(getApartamentos().find(a => a.nombre === "Apartamento Galerías")?.imagen).toBe("https://example.com/galerias.jpg");

  });
  it("vincula una zona por ID sin exigir localidad manual", async () => {
    const save = jest.fn();
    const a = ownApartment();
    render(<FormApartamento apartamento={{ ...a, localidad: "" }} zonas={await getZonas()} onSave={save} onCancel={jest.fn()} />);
    await userEvent.selectOptions(screen.getByTestId("input-zonaId"), "1");
    await userEvent.click(screen.getByTestId("submit-apartment"));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ zonaId: "1", localidad: "Chapinero" }));
  });
});

describe("HU47 — Editar apartamento", () => {
  it("carga y guarda los datos de la publicación propia", async () => {
    const a = ownApartment();
    render(<ApartamentosPage />);
    await userEvent.click(await screen.findByTestId("edit-apartment"));
    expect(screen.getByTestId("input-nombre")).toHaveValue(a.nombre);
    await userEvent.clear(screen.getByTestId("input-nombre"));
    await userEvent.type(screen.getByTestId("input-nombre"), "Galerías actualizado");
    await userEvent.click(screen.getByTestId("submit-apartment"));
    await screen.findByRole("link", { name: "Galerías actualizado" });
    expect(getApartamentos().find(x => x.id === a.id)?.nombre).toBe("Galerías actualizado");
  });
  it("cancelar descarta cambios", async () => {
    const a = ownApartment();
    render(<ApartamentosPage />);
    await userEvent.click(await screen.findByTestId("edit-apartment"));
    await userEvent.type(screen.getByTestId("input-nombre"), " borrador");
    await userEvent.click(screen.getByTestId("cancel-apartment"));
    expect(screen.queryByTestId("apartment-form")).not.toBeInTheDocument();
    expect(getApartamentos().find(x => x.id === a.id)?.nombre).toBe(a.nombre);
  });
  it("no ofrece edición sobre apartamentos de otra cuenta", async () => {
    render(<ApartamentosPage />);
    await screen.findAllByTestId("apartment-card");
    expect(screen.queryByTestId("edit-apartment")).not.toBeInTheDocument();
  });
  it("no permite publicar sin sesión", async () => {
    mockUser = null;
    render(<ApartamentosPage />);
    await screen.findAllByTestId("apartment-card");
    expect(screen.queryByTestId("apartment-form")).not.toBeInTheDocument();
  });
});

describe("HU48 — Eliminar apartamento", () => {
  it("abrir el diálogo no elimina", async () => {
    const a = ownApartment(); render(<ApartamentosPage />);
    await userEvent.click(await screen.findByTestId("delete-apartment"));
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(getApartamentos().some(x => x.id === a.id)).toBe(true);
  });
  it("Escape cancela y mantiene la publicación", async () => {
    const a = ownApartment(); render(<ApartamentosPage />);
    await userEvent.click(await screen.findByTestId("delete-apartment"));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getApartamentos().some(x => x.id === a.id)).toBe(true);
  });
  it("confirmar elimina y actualiza la lista", async () => {
    const a = ownApartment(); render(<ApartamentosPage />);
    await userEvent.click(await screen.findByTestId("delete-apartment"));
    await userEvent.click(screen.getByTestId("btn-confirmar"));
    await waitFor(() => expect(cards()).toHaveLength(20));
    expect(getApartamentos().some(x => x.id === a.id)).toBe(false);
  });
  it("no ofrece eliminar apartamentos ajenos", async () => {
    render(<ApartamentosPage />);
    await screen.findAllByTestId("apartment-card");
    expect(screen.queryByTestId("delete-apartment")).not.toBeInTheDocument();
  });
});

describe("HU51 — Comparar apartamentos", () => {
  it("requiere al menos dos apartamentos", async () => {
    render(<ApartamentosPage />);
    await screen.findAllByTestId("apartment-card");
    await userEvent.click(screen.getAllByTestId("compare-apartment")[0]);
    expect(screen.queryByTestId("apartment-comparison")).not.toBeInTheDocument();
  });
  it("compara precio, localidad, tamaño y calificación", async () => {
    render(<ApartamentosPage />);
    await screen.findAllByTestId("apartment-card");
    for (const id of ["demo-3", "demo-2"]) {
      const card = cards().find(card => card.getAttribute("data-id") === id)!;
      await userEvent.click(within(card).getByTestId("compare-apartment"));
    }
    const table = screen.getByTestId("apartment-comparison");
    expect(table).toHaveTextContent("La Candelaria");
    expect(table).toHaveTextContent("Teusaquillo");
    expect(table).toHaveTextContent("38 m²");
    expect(table).toHaveTextContent("3.0");
    expect(within(table).getAllByRole("row")).toHaveLength(6);
  });
  it("limita la selección a tres", async () => {
    ownApartment(); render(<ApartamentosPage />);
    await screen.findAllByTestId("apartment-card");
    for (const box of screen.getAllByTestId("compare-apartment").slice(0, 3)) await userEvent.click(box);
    expect(screen.getAllByTestId("compare-apartment")[3]).toBeDisabled();
  });
  it("desmarcar retira el apartamento de la comparación", async () => {
    render(<ApartamentosPage />);
    await screen.findAllByTestId("apartment-card");
    const boxes = screen.getAllByTestId("compare-apartment");
    await userEvent.click(boxes[0]); await userEvent.click(boxes[1]); await userEvent.click(boxes[0]);
    expect(screen.queryByTestId("apartment-comparison")).not.toBeInTheDocument();
  });
});


describe("HU44 — Ordenar resultados", () => {
  it("ordena por precio ascendente y descendente", async () => {
    render(<ApartamentosPage />); await screen.findAllByTestId("apartment-card");
    expect(cards()[0]).toHaveTextContent("Sumapaz");
    await userEvent.selectOptions(screen.getByTestId("sort-apartments"), "precioDesc");
    expect(cards()[0]).toHaveTextContent("Usaquén");
  });
  it("ordena por área sin perder los filtros", async () => {
    render(<ApartamentosPage />); await screen.findAllByTestId("apartment-card");
    await userEvent.type(screen.getByTestId("filter-habitaciones"), "2");
    await userEvent.selectOptions(screen.getByTestId("sort-apartments"), "areaDesc");
    expect(cards()).toHaveLength(16); expect(cards()[0]).toHaveTextContent("Usaquén");
    expect(cards().some(card => card.getAttribute("data-id") === "demo-3")).toBe(false);
  });
  it("ordena por cercanía al centro de una zona elegida", async () => {
    render(<ApartamentosPage />); await screen.findAllByTestId("apartment-card");
    await userEvent.selectOptions(screen.getByTestId("sort-apartments"), "cercania");
    await userEvent.selectOptions(screen.getByTestId("sort-reference"), "1");
    expect(cards()[0]).toHaveTextContent("Chapinero");
    expect(screen.getByText(/Distancia aproximada en línea recta/)).toBeVisible();
  });
  it("explica la referencia faltante en lugar de inventar una distancia", async () => {
    render(<ApartamentosPage />); await screen.findAllByTestId("apartment-card");
    await userEvent.selectOptions(screen.getByTestId("sort-apartments"), "cercania");
    expect(screen.getByText(/Selecciona una zona para ordenar/)).toBeVisible();
    expect(cards()[0]).toHaveTextContent("Sumapaz");
  });
});

describe("HU49 — Listar mis apartamentos", () => {
  it("muestra solo los del usuario autenticado", async () => {
    ownApartment(); render(<ApartamentosPage />); await screen.findAllByTestId("apartment-card");
    await userEvent.click(screen.getByTestId("my-apartments"));
    expect(cards()).toHaveLength(1); expect(cards()[0]).toHaveTextContent("Galerías");
  });
  it("muestra vacío cuando no hay publicaciones propias", async () => {
    render(<ApartamentosPage />); await screen.findAllByTestId("apartment-card");
    await userEvent.click(screen.getByTestId("my-apartments"));
    expect(cards()).toHaveLength(0); expect(screen.getByText(/No hay apartamentos para esta búsqueda/)).toBeVisible();
  });
  it("permite regresar al catálogo completo", async () => {
    ownApartment(); render(<ApartamentosPage />); await screen.findAllByTestId("apartment-card");
    await userEvent.click(screen.getByTestId("my-apartments"));
    await userEvent.click(screen.getByTestId("all-apartments"));
    expect(cards()).toHaveLength(21);
  });
  it("pide iniciar sesión sin exponer publicaciones como propias", async () => {
    ownApartment(); mockUser = null; render(<ApartamentosPage />); await screen.findAllByTestId("apartment-card");
    await userEvent.click(screen.getByTestId("my-apartments"));
    expect(cards()).toHaveLength(0); expect(screen.getByTestId("my-apartments-login")).toBeVisible();
  });
});

describe("Regresión — fotos", () => {
  it("rechaza un protocolo de imagen no permitido", async () => {
    const save = jest.fn(); render(<FormApartamento apartamento={ownApartment()} zonas={[]} onSave={save} onCancel={jest.fn()} />);
    await userEvent.type(screen.getByTestId("input-imagen"), "javascript:alert(1)");
    await userEvent.tab(); expect(screen.getByTestId("error-imagen")).toBeVisible();
    await userEvent.click(screen.getByTestId("submit-apartment")); expect(save).not.toHaveBeenCalled();
  });
  it("una imagen rota muestra un reemplazo legible", () => {
    render(<FotoApartamento src="https://example.com/404.jpg" nombre="Galerías" />);
    fireEvent.error(screen.getByTestId("apartment-photo"));
    expect(screen.getByTestId("apartment-photo-fallback")).toHaveTextContent("Sin foto");
  });
});
