import { iniciarVivienda, usuarioVivienda, visitarSinSesion, recargarVivienda } from "../support/vivienda";
beforeEach(iniciarVivienda);
const targets=[{url:"/es/apartamentos/demo-1",key:"convive:opiniones",entity:{apartamentoId:"demo-1"}},{url:"/es/zonas/1",key:"convive:opiniones:zonas",entity:{zonaId:"1"}}];
function seed(target:typeof targets[number],userId=usuarioVivienda.id){
  cy.visitar(target.url,{onBeforeLoad(win){win.localStorage.setItem(target.key,JSON.stringify([{id:"op-e2e",...target.entity,userId,nombre:"Persona",puntaje:4,comentario:"Buen transporte en Bogotá"}]));}});
}
describe("HU53 — Calificar zona o apartamento",()=>{
  it("caso exitoso: publica en ambos tipos de ubicación",()=>{
    for(const target of targets){cy.visitar(target.url);cy.get("[data-cy=input-comentario]").type("Parques y transporte cercano");cy.get("[data-cy=input-puntaje]").select("4");cy.get("[data-cy=save-opinion]").click();cy.contains("[data-cy=opinion-card]","Parques y transporte cercano").should("contain","4 / 5");}
  });
  it("caso que falla: no publica comentarios vacíos",()=>{
    for(const target of targets){cy.visitar(target.url);cy.get("[data-cy=save-opinion]").click();cy.get("[data-cy=error-comentario]").should("be.visible");cy.get("[data-cy=delete-opinion]").should("not.exist");}
  });
});
describe("HU54 — Editar calificación",()=>{
  it("caso exitoso: precarga y actualiza sin duplicar",()=>{
    for(const target of targets){seed(target);cy.get("[data-cy=input-comentario]").should("have.value","Buen transporte en Bogotá").clear().type("Ahora hay más ruido");cy.get("[data-cy=save-opinion]").click();recargarVivienda();cy.contains("[data-cy=opinion-card]","Ahora hay más ruido").should("exist");cy.contains("[data-cy=opinion-card]","Buen transporte en Bogotá").should("not.exist");}
  });
  it("caso que falla: comentario vacío conserva la opinión anterior",()=>{
    for(const target of targets){seed(target);cy.get("[data-cy=input-comentario]").clear();cy.get("[data-cy=save-opinion]").click();cy.get("[data-cy=error-comentario]").should("be.visible");cy.contains("[data-cy=opinion-card]","Buen transporte en Bogotá").should("exist");}
  });
});
describe("HU55 — Eliminar calificación",()=>{
  it("caso exitoso: elimina la opinión propia de ambos tipos",()=>{
    for(const target of targets){seed(target);cy.get("[data-cy=delete-opinion]").click();cy.contains("[data-cy=opinion-card]","Buen transporte en Bogotá").should("not.exist");recargarVivienda();cy.get("[data-cy=delete-opinion]").should("not.exist");}
  });
  it("caso que falla: no ofrece eliminar opiniones ajenas",()=>{
    for(const target of targets){seed(target,"otra-cuenta");cy.contains("[data-cy=opinion-card]","Buen transporte en Bogotá").should("exist");cy.get("[data-cy=delete-opinion]").should("not.exist");}
  });
});
describe("HU56 — Consultar calificaciones",()=>{
  it("caso exitoso: un visitante puede leer opiniones de ambos tipos",()=>{
    for(const target of targets){seed(target,"otra-cuenta");visitarSinSesion(target.url);cy.contains("[data-cy=opinion-card]","Buen transporte en Bogotá").should("be.visible");cy.get("[data-cy=opinion-form]").should("not.exist");}
  });
  it("caso que falla: una zona sin opiniones informa el estado vacío",()=>{
    cy.visitar("/es/zonas/1");cy.get("[data-cy=zone-reviews]").should("contain","Todavía no hay opiniones");cy.get("[data-cy=opinion-card]").should("not.exist");
  });
});
