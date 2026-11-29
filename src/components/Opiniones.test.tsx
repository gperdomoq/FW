import { simularApiVivienda } from "@/test-utils/api-vivienda";
beforeEach(() => simularApiVivienda(() => mockUser?.id ?? ""));
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Opiniones from "./Opiniones";
import { useOpiniones, useOpinionesZona } from "@/hooks/useOpiniones";
import { getOpiniones, getZonaOpiniones, saveOpinion, saveZonaOpinion, type User } from "@/lib/storage";
let mockUser: User | null = {id:"martin",name:"Martín",email:"martin@example.com",password:"test"};
jest.mock("@/lib/auth-context", () => ({useAuth: () => ({user:mockUser,loading:false})}));
beforeEach(() => {mockUser={id:"martin",name:"Martín",email:"martin@example.com",password:"test"};});
function Harness({zona}: {zona:boolean}) {
  const a=useOpiniones(), z=useOpinionesZona(), state=zona?z:a;
  return <Opiniones id={zona?"1":"demo-1"} zona={zona} opiniones={state.opiniones.filter(o => "zonaId" in o ? o.zonaId==="1" : o.apartamentoId==="demo-1")} loading={state.loading} error={state.error} />;
}
function seed(zona:boolean, userId="martin") {
  const data={userId,nombre:"Persona",puntaje:4,comentario:"Buen transporte en Bogotá"};
  if(zona) saveZonaOpinion({...data,zonaId:"1"}); else saveOpinion({...data,apartamentoId:"demo-1"});
}
function own(zona:boolean) {return (zona?getZonaOpiniones():getOpiniones()).filter(o=>o.userId==="martin");}
async function change(text:string) {await userEvent.clear(screen.getByTestId("input-comentario")); await userEvent.type(screen.getByTestId("input-comentario"),text);}

describe("HU53 — Calificar zona o apartamento", () => {
  for(const zona of [false,true]) {
    const label=zona?"zona":"apartamento";
    it(`publica una opinión válida de ${label} y actualiza el promedio`,async()=>{
      render(<Harness zona={zona}/>); await screen.findByTestId("opinion-form");
      await change("Buen acceso al transporte"); await userEvent.selectOptions(screen.getByTestId("input-puntaje"),"2"); await userEvent.click(screen.getByTestId("save-opinion"));
      await waitFor(()=>expect(own(zona)).toHaveLength(1));
      expect(own(zona)[0].puntaje).toBe(2); expect(await screen.findByText("Buen acceso al transporte", {selector:"p"})).toBeVisible();
      expect(screen.getByRole("status")).toHaveTextContent(zona?"2.0":"3.0");
    });
    it(`rechaza un comentario vacío en ${label}`,async()=>{
      render(<Harness zona={zona}/>); await screen.findByTestId("opinion-form");
      await userEvent.click(screen.getByTestId("save-opinion")); expect(screen.getByTestId("error-comentario")).toBeVisible(); expect(own(zona)).toHaveLength(0);
    });
  }
});
describe("HU54 — Editar calificación",()=>{
  for(const zona of [false,true]) {
    it(`precarga y actualiza ${zona?"zona":"apartamento"} sin duplicar`,async()=>{
      seed(zona);render(<Harness zona={zona}/>);expect(await screen.findByTestId("input-comentario")).toHaveValue("Buen transporte en Bogotá");
      await change("Ahora hay más ruido");await userEvent.selectOptions(screen.getByTestId("input-puntaje"),"3");await userEvent.click(screen.getByTestId("save-opinion"));
      await screen.findByText("Ahora hay más ruido", {selector:"p"});expect(own(zona)).toHaveLength(1);expect(own(zona)[0].puntaje).toBe(3);
    });
    it(`una edición inválida conserva la opinión anterior de ${zona?"zona":"apartamento"}`,async()=>{
      seed(zona);render(<Harness zona={zona}/>);await screen.findByTestId("input-comentario");await change("   ");await userEvent.click(screen.getByTestId("save-opinion"));
      expect(screen.getByTestId("error-comentario")).toBeVisible();expect(own(zona)[0].comentario).toBe("Buen transporte en Bogotá");
    });
  }
});
describe("HU55 — Eliminar calificación",()=>{
  for(const zona of [false,true]) {
    it(`elimina la opinión propia de ${zona?"zona":"apartamento"} y actualiza la lista`,async()=>{
      seed(zona);render(<Harness zona={zona}/>);await userEvent.click(await screen.findByTestId("delete-opinion"));
      await waitFor(()=>expect(screen.queryByText("Buen transporte en Bogotá")).not.toBeInTheDocument());expect(own(zona)).toHaveLength(0);expect(screen.getByTestId("input-comentario")).toHaveValue("");
    });
    it(`no ofrece eliminar la opinión ajena de ${zona?"zona":"apartamento"}`,async()=>{
      seed(zona,"otra");render(<Harness zona={zona}/>);await screen.findByText("Buen transporte en Bogotá");
      expect(screen.queryByTestId("delete-opinion")).not.toBeInTheDocument();expect((zona?getZonaOpiniones():getOpiniones()).some(o=>o.userId==="otra")).toBe(true);
    });
  }
});
describe("HU56 — Consultar calificaciones",()=>{
  it("un visitante consulta opiniones y promedio de apartamento",async()=>{
    seed(false,"otra");mockUser=null;render(<Harness zona={false}/>);await screen.findByText("Buen transporte en Bogotá");
    expect(screen.getAllByTestId("opinion-card")).toHaveLength(2);expect(screen.getByRole("status")).toHaveTextContent("4.0");expect(screen.queryByTestId("opinion-form")).not.toBeInTheDocument();
  });
  it("un visitante consulta opiniones de zona sin mezclar otras zonas",async()=>{
    seed(true,"otra");saveZonaOpinion({zonaId:"2",userId:"otra",nombre:"Otro",puntaje:1,comentario:"Opinión de otra zona"});mockUser=null;render(<Harness zona/>);
    await screen.findByText("Buen transporte en Bogotá");expect(screen.queryByText("Opinión de otra zona")).not.toBeInTheDocument();expect(screen.queryByTestId("opinion-form")).not.toBeInTheDocument();
  });
  it("una zona sin opiniones muestra un estado vacío",async()=>{
    mockUser=null;render(<Harness zona/>);expect(await screen.findByText(/Todavía no hay opiniones/)).toBeVisible();expect(screen.queryByTestId("opinion-card")).not.toBeInTheDocument();
  });
  it("un fallo de carga no se presenta como una calificación cero",()=>{
    mockUser=null;render(<Opiniones id="1" zona opiniones={[]} loading={false} error/>);
    expect(screen.getByRole("status")).toHaveTextContent(/No se pudieron cargar/);expect(screen.getByRole("status")).not.toHaveTextContent("0.0");
  });
});
