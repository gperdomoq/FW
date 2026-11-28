import { iniciarVivienda, recargarVivienda } from "../support/vivienda";
beforeEach(iniciarVivienda);
describe("Regresión — integración con el equipo",()=>{
  it("selecciona una zona, conserva el popup y abre sus enlaces",()=>{
    cy.visitar("/es/mapa");cy.get("[data-cy=location-map]").should("have.class","leaflet-container");
    cy.get(".leaflet-overlay-pane path.leaflet-interactive").first().click({force:true});
    cy.get("[data-cy=item-zona-mapa][aria-pressed=true]").should("have.length",1);cy.get(".leaflet-popup-content a").should("be.visible");
    cy.get("[data-cy=link-ver-zona]").should("have.attr","href").then(href=>{
      cy.get("[data-cy=link-ver-zona]").click();cy.location("pathname",{timeout:20000}).should("eq",String(href));
    });
    cy.get("[data-cy=zone-reviews]",{timeout:20000}).should("exist");
    cy.get("[data-cy=link-crear-alerta]",{timeout:20000}).should("have.attr","href").and("include","/alertas/nueva?zonaId=");
    cy.get("[data-cy=link-ver-foro-zona]").should("have.attr","href").and("include","/foro?zonaId=");cy.get("#analisis").should("exist");
  });
  it("conserva favoritos junto a comparaciones guardadas",()=>{
    cy.get('[data-id="demo-1"] [data-cy=guardar-apartamento]').click().should("have.attr","aria-pressed","true");
    cy.visitar("/es/guardados");recargarVivienda();cy.get("[data-cy=guardar-apartamento]").should("have.length",1).click();cy.get("[data-cy=guardar-apartamento]").should("not.exist");
    cy.get("#comparaciones").should("exist");
  });
});
