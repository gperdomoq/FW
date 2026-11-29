describe("Vivienda con la API del ciclo 2", () => {
  it("filtra el catálogo y abre el detalle que devolvió PostgreSQL", () => {
    cy.intercept("GET", "**/apartamentos?*").as("buscar");
    cy.visitar("/es/apartamentos");
    cy.get("[data-cy=filter-texto]").type("Calle 45");
    cy.get("[data-cy=apartment-card]").should("have.length", 1);
    cy.get("[data-cy=apartment-detail]").click();
    cy.get("h1").should("contain", "Chapinero");
    cy.get("[data-cy=apartment-reviews]").should("be.visible");
  });
  it("compara dos zonas públicas y pide sesión para guardar", () => {
    cy.visitar("/es/comparar");
    cy.get("[data-cy=compare-zone]").eq(0).check();
    cy.get("[data-cy=compare-zone]").eq(1).check();
    cy.get("[data-cy=zone-comparison] thead th").should("have.length", 3);
    cy.get("[data-cy=save-comparison]").should("not.exist");
  });
});
