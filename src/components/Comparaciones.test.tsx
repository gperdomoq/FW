import { responderComoElBack } from "@/test-utils/api-mock";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Page from "@/app/[locale]/comparar/page";
import GuardarComparacion from "./GuardarComparacion";
import ComparacionesGuardadas from "./ComparacionesGuardadas";
import { getComparaciones, type ComparacionGuardada } from "@/lib/comparaciones";
import { getApartamentos, type User } from "@/lib/storage";
import type { Zona } from "@/services/zonas";
let mockUser: User | null = {id:"martin", name:"Martín", email:"martin@example.com", password:"test"};
jest.mock("@/lib/auth-context", () => ({ useAuth: () => ({user:mockUser, loading:false}) }));
const zones: Zona[] = [
  {id:"1", nombre:"Galerías creada", localidad:"Teusaquillo", estrato:3, precioPromedio:1000000, descripcion:"Parques", likes:0, puntaje:0, contaminacion:20},
  {id:"2", nombre:"Chapinero editado", localidad:"Chapinero", estrato:4, precioPromedio:1900000, descripcion:"Transporte", likes:0, puntaje:0, contaminacion:70},
  {id:"3", nombre:"Suba", localidad:"Suba", estrato:3, precioPromedio:1200000, descripcion:"", likes:0, puntaje:0},
  {id:"4", nombre:"Usaquén", localidad:"Usaquén", estrato:4, precioPromedio:1600000, descripcion:"", likes:0, puntaje:0},
];
let guardadas: ComparacionGuardada[];
beforeEach(() => {
  guardadas = [];
  global.fetch = jest.fn(async (input, init) => {
    const path = new URL(String(input)).pathname;
    // las zonas las atiende el back falso: pedirlas con getZonas() volvería a
    // entrar por este mismo fetch
    if (path === "/zonas") return responderComoElBack(input, init);
    const lista = zones;
    let result: unknown = [];
    if (init?.method === "POST") {
      const {tipo, ids} = JSON.parse(String(init.body));
      const contenido = tipo === "zonas" ? {tipo, zonas:lista.filter(z => ids.includes(Number(z.id)))} :
        {tipo, apartamentos:getApartamentos().slice(0,2), opiniones:[]};
      guardadas.push({id:"1",userId:mockUser!.id,fecha:new Date().toISOString(),contenido});
    } else if (init?.method === "DELETE") guardadas = guardadas.filter(c => path !== "/comparaciones/" + c.id);
    else result = guardadas.filter(c => c.userId === mockUser?.id);
    return {ok:true,status:200,json:async () => result} as Response;
  });
});
beforeEach(() => { mockUser={id:"martin", name:"Martín", email:"martin@example.com", password:"test"}; localStorage.setItem("convive:zonas", JSON.stringify(zones)); });
describe("HU50 — Comparar zonas", () => {
  it("compara zonas creadas y editadas con sus valores guardados", async () => {
    render(<Page />); const boxes = await screen.findAllByTestId("compare-zone");
    await userEvent.click(boxes[0]); await userEvent.click(boxes[1]);
    const table=screen.getByTestId("zone-comparison");
    expect(table).toHaveTextContent("Galerías creada"); expect(table).toHaveTextContent("Chapinero editado"); expect(table).toHaveTextContent("1.900.000");
    expect(table).toHaveTextContent("Contaminación (menor es mejor)"); expect(table).toHaveTextContent("70");
  });
  it("no compara con una sola selección", async () => {
    render(<Page />); await userEvent.click((await screen.findAllByTestId("compare-zone"))[0]);
    expect(screen.queryByTestId("zone-comparison")).not.toBeInTheDocument(); expect(screen.queryByTestId("save-comparison")).not.toBeInTheDocument();
  });
  it("limita a tres zonas y libera la cuarta al quitar una", async () => {
    render(<Page />); const boxes=await screen.findAllByTestId("compare-zone");
    for (const box of boxes.slice(0,3)) await userEvent.click(box);
    expect(boxes[3]).toBeDisabled(); await userEvent.click(screen.getAllByTestId("remove-selected-zone")[0]); expect(boxes[3]).toBeEnabled();
  });
  it("buscar no pierde la selección y las zonas eliminadas no aparecen", async () => {
    localStorage.setItem("convive:zonas",JSON.stringify(zones.slice(0,2)));
    render(<Page />); await userEvent.click((await screen.findAllByTestId("compare-zone"))[0]);
    await userEvent.type(screen.getByTestId("compare-zone-search"),"chapinero");
    expect(screen.getAllByTestId("compare-zone")).toHaveLength(1); expect(screen.getByTestId("remove-selected-zone")).toHaveTextContent("Galerías");
    expect(screen.queryByText("Suba · Suba")).not.toBeInTheDocument();
  });
});
describe("HU52 — Guardar comparación", () => {
  it("guarda apartamentos y conserva la instantánea al volver", async () => {
    const content={tipo:"apartamentos" as const, apartamentos:getApartamentos().slice(0,2), opiniones:[]};
    const view=render(<GuardarComparacion contenido={content} />); await userEvent.click(screen.getByTestId("save-comparison"));
    expect(await getComparaciones()).toHaveLength(1); view.unmount(); localStorage.setItem("convive:apartamentos","[]");
    render(<ComparacionesGuardadas />); expect(await screen.findByTestId("saved-comparison")).toHaveTextContent("Chapinero");
  });
  it("guarda también zonas y permite quitar la comparación", async () => {
    render(<><GuardarComparacion contenido={{tipo:"zonas",zonas:zones.slice(0,2)}} /><ComparacionesGuardadas /></>);
    await userEvent.click(screen.getByTestId("save-comparison")); const item=await screen.findByTestId("saved-comparison");
    expect(item).toHaveTextContent("Galerías creada");
    await userEvent.click(within(item).getByTestId("delete-saved-comparison"));
    await waitFor(() => expect(screen.queryByTestId("saved-comparison")).not.toBeInTheDocument()); expect(await getComparaciones()).toHaveLength(0);
  });
  it("no muestra comparaciones de otra cuenta", async () => {
    guardadas.push({id:"3",userId:"otra",fecha:new Date().toISOString(),contenido:{tipo:"zonas",zonas:zones.slice(0,2)}}); render(<ComparacionesGuardadas />);
    expect(await screen.findByText("Aún no tienes comparaciones guardadas.")).toBeVisible(); expect(screen.queryByTestId("saved-comparison")).not.toBeInTheDocument();
  });
  it("pide sesión para guardar", () => {
    mockUser=null; render(<GuardarComparacion contenido={{tipo:"zonas",zonas:zones.slice(0,2)}} />);
    expect(screen.queryByTestId("save-comparison")).not.toBeInTheDocument(); expect(screen.getByRole("link")).toHaveAttribute("href","/es/login");

  });
});
