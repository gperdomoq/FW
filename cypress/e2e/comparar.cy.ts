import { iniciarVivienda, visitarSinSesion, recargarVivienda } from "../support/vivienda";
beforeEach(iniciarVivienda);
describe("HU50 — Comparar zonas",()=>{
  it("caso exitoso: incluye zonas creadas y editadas y explica contaminación",()=>{
    cy.visitar("/es/comparar",{onBeforeLoad(win){win.localStorage.setItem("convive:zonas",JSON.stringify([
      {id:"nueva",nombre:"Galerías nueva",localidad:"Teusaquillo",precioPromedio:1300000,estrato:3,descripcion:"Parques",likes:0,puntaje:0,contaminacion:20},
      {id:"editada",nombre:"Chapinero editado",localidad:"Chapinero",precioPromedio:1800000,estrato:4,descripcion:"Transporte",likes:0,puntaje:0,contaminacion:60}
    ]));}});
    cy.get("[data-cy=compare-zone]").check();cy.get("[data-cy=zone-comparison]").should("contain","Galerías nueva").and("contain","Chapinero editado").and("contain","menor es mejor");
  });
  it("caso que falla: no compara una sola zona ni permite una cuarta",()=>{
    cy.visitar("/es/comparar");cy.get("[data-cy=compare-zone]").eq(0).check();cy.get("[data-cy=zone-comparison]").should("not.exist");
    cy.get("[data-cy=compare-zone]").eq(1).check();cy.get("[data-cy=compare-zone]").eq(2).check();cy.get("[data-cy=compare-zone]").eq(3).should("be.disabled");
  });
});
describe("HU51 — Comparar apartamentos",()=>{
  it("caso exitoso: compara dos apartamentos lado a lado",()=>{
    cy.get('[data-id="demo-3"] [data-cy=compare-apartment]').check();cy.get('[data-id="demo-2"] [data-cy=compare-apartment]').check();cy.get("[data-cy=apartment-comparison]").should("contain","Teusaquillo").and("contain","La Candelaria").and("contain","62 m²");
  });
  it("caso que falla: uno solo no genera comparación",()=>{
    cy.get("[data-cy=compare-apartment]").eq(0).check();cy.get("[data-cy=apartment-comparison]").should("not.exist");cy.get("[data-cy=save-comparison]").should("not.exist");
  });
});
describe("HU52 — Guardar comparación",()=>{
  it("caso exitoso: guarda apartamentos y zonas y los consulta tras recargar",()=>{
    cy.get('[data-id="demo-3"] [data-cy=compare-apartment]').check();cy.get('[data-id="demo-2"] [data-cy=compare-apartment]').check();cy.get("[data-cy=save-comparison]").click();cy.get("[data-cy=comparison-save-status]").should("contain","Comparación guardada");
    cy.visitar("/es/comparar");cy.get("[data-cy=compare-zone]").eq(0).check();cy.get("[data-cy=compare-zone]").eq(1).check();cy.get("[data-cy=save-comparison]").click();
    cy.visitar("/es/guardados");recargarVivienda();cy.get("[data-cy=saved-comparison]").should("have.length",2);cy.get("[data-cy=apartment-comparison]").should("exist");cy.get("[data-cy=zone-comparison]").should("exist");
  });
  it("caso que falla: no permite guardar sin sesión",()=>{
    visitarSinSesion("/es/comparar");cy.get("[data-cy=compare-zone]").eq(0).check();cy.get("[data-cy=compare-zone]").eq(1).check();cy.get("[data-cy=save-comparison]").should("not.exist");cy.contains("Inicia sesión para guardar esta comparación").should("be.visible");
  });
});
