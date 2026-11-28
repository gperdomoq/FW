describe("HU29 — Buscar zona por nombre o dirección", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visitar("/es/zonas");
  });

  it("caso exitoso: buscar por nombre muestra solo esa zona", () => {
    cy.get("[data-cy=input-buscar-zonas]").type("Chapinero");
    cy.get("[data-cy=btn-buscar-zonas]").click();

    cy.url().should("include", "search=Chapinero");
    cy.contains("a", "Chapinero");
    cy.contains("a", "La Candelaria").should("not.exist");
  });

  it("caso que falla: una búsqueda sin coincidencias muestra el mensaje de vacío", () => {
    cy.get("[data-cy=input-buscar-zonas]").type("zona-que-no-existe");
    cy.get("[data-cy=btn-buscar-zonas]").click();

    cy.get("[data-cy=zonas-vacio]").should("be.visible");
  });
});

describe("HU30 — Autocompletar búsqueda de zonas", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visitar("/es/zonas");
  });

  it("caso exitoso: escribir muestra sugerencias y elegir una busca esa zona", () => {
    cy.get("[data-cy=input-buscar-zonas]").type("Chapin");
    cy.get("[data-cy=sugerencia-zona]").first().click();

    cy.url().should("include", "search=Chapinero");
    cy.contains("a", "Chapinero");
  });

  it("caso que falla: un texto sin coincidencias no muestra sugerencias", () => {
    cy.get("[data-cy=input-buscar-zonas]").type("zona-que-no-existe-en-ningun-lado");

    cy.get("[data-cy=sugerencias-zonas]").should("not.exist");
  });
});

describe("HU31 — Ver resultados de búsqueda de zonas", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visitar("/es/zonas");
  });

  it("caso exitoso: el filtro de precio máximo excluye las zonas más caras", () => {
    cy.get("[data-cy=btn-filtros]").click();
    cy.get("[data-cy=filtro-precio-max]").type("1200000");
    cy.get("[data-cy=btn-aplicar-filtros]").click();

    // Ojo: no se puede usar cy.contains("a", "Chapinero") a secas — hay un
    // apartamento de ejemplo llamado "Apartamento en Chapinero" en la
    // sección de abajo, que no se filtra por precio de zona. Hay que
    // acotar el selector a los links que van a /zonas/...
    cy.contains('a[href*="/zonas/"]', "La Candelaria");
    cy.contains('a[href*="/zonas/"]', "Chapinero").should("not.exist");
  });

  it("caso que falla: un precio máximo muy bajo no deja ninguna zona y se muestra el vacío", () => {
    cy.get("[data-cy=btn-filtros]").click();
    cy.get("[data-cy=filtro-precio-max]").type("100000");
    cy.get("[data-cy=btn-aplicar-filtros]").click();

    cy.get("[data-cy=zonas-vacio]").should("be.visible");
  });
});
