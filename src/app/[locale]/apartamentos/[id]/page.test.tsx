import { simularApiVivienda } from "@/test-utils/api-vivienda";
beforeEach(() => simularApiVivienda(() => ""));
import { render, screen } from "@testing-library/react";
import Page from "./page";
import { saveApartamento } from "@/lib/storage";
let mockId = "demo-1";
jest.mock("next/navigation", () => ({ useParams: () => ({ id: mockId }), useRouter: () => ({push:jest.fn()}) }));
jest.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: null, loading: false }) }));
jest.mock("@/components/MapaUbicaciones", () => ({ __esModule: true, default: ({ puntos }: { puntos: {lat:number;lng:number}[] }) => <div data-cy="map-coords">{puntos.map(p => `${p.lat},${p.lng}`)}</div> }));
beforeEach(() => { mockId = "demo-1"; });
describe("HU45 — Ver detalle de apartamento", () => {
  it("muestra información, dirección y coordenadas del apartamento", async () => {
    render(<Page />);
    expect(await screen.findByRole("heading", {level:1})).toHaveTextContent("Chapinero");
    expect(screen.getByText(/Calle 45/)).toBeVisible();
    expect(screen.getByTestId("map-coords")).toHaveTextContent("4.628,-74.067");
  });
  it("muestra no encontrado cuando el ID no existe", async () => {
    mockId = "ausente"; render(<Page />);
    expect(await screen.findByText(/Apartamento no encontrado/)).toBeVisible();
    expect(screen.queryByTestId("map-coords")).not.toBeInTheDocument();
  });
  it("enlaza una zona creada con su ID y coordenadas actuales", async () => {
    localStorage.setItem("convive:zonas", JSON.stringify([{ id:"nueva", nombre:"Galerías nueva", localidad:"Teusaquillo", lat:4.65, lng:-74.08 }]));
    const a = saveApartamento({ownerId:"owner", zonaId:"nueva", nombre:"Galerías", localidad:"Teusaquillo", direccion:"Calle 53", precio:1000000, habitaciones:2, area:50, descripcion:"Parques"});
    mockId = a.id; render(<Page />);
    expect(await screen.findByRole("link", {name:/zona/i})).toHaveAttribute("href", "/es/zonas/nueva?origen=vivienda#opiniones-zona");
    expect(screen.getByTestId("map-coords")).toHaveTextContent("4.65,-74.08");
  });
  it("permite consultar opiniones públicas sin sesión", async () => {
    render(<Page />);
    expect(await screen.findByTestId("opinion-card")).toHaveTextContent("4 / 5");
    expect(screen.queryByTestId("opinion-form")).not.toBeInTheDocument();
  });
});
