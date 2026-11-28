// R07 — Búsqueda de zonas mediante mapa

describe("HU24 — Seleccionar zona desde el mapa", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visitar("/es/mapa");
  });

  it("caso exitoso: al elegir una zona se muestra su resumen", () => {
    cy.contains("[data-cy=item-zona-mapa]", "Teusaquillo").click();

    cy.get("[data-cy=panel-zona]").should("contain", "Teusaquillo").and("contain", "4");
    cy.get("[data-cy=link-ver-zona]").click();
    // la primera vez la página de detalle tarda en compilar
    cy.url({ timeout: 15000 }).should("include", "/es/zonas/3");
  });

  it("caso que falla: sin seleccionar nada, el panel lo indica", () => {
    cy.get("[data-cy=item-zona-mapa]").should("have.length", 20);
    cy.get("[data-cy=panel-zona]").should("contain", "Aún no has seleccionado ninguna zona");
  });
});

describe("HU25 — Filtrar zonas en el mapa", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visitar("/es/mapa");
    cy.get("[data-cy=tab-filtros]").click();
  });

  it("caso exitoso: filtra por estrato", () => {
    cy.get("[data-cy=filtro-estrato]").select("4");

    cy.get("[data-cy=item-zona-mapa]").should("have.length", 2);
    cy.get("[data-cy=total-mapa]").should("contain", "2 zonas en el mapa");
  });

  it("caso que falla: un precio muy bajo no deja zonas y muestra el mensaje", () => {
    cy.get("[data-cy=filtro-precio]").type("300000");

    cy.get("[data-cy=mapa-vacio]").should("contain", "No hay zonas con esos filtros");
    cy.get("[data-cy=item-zona-mapa]").should("not.exist");
  });
});

describe("HU57 — Buscar zonas cerca de un lugar", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visitar("/es/mapa");
    cy.get("[data-cy=tab-filtros]").click();
    cy.get("[data-cy=lugar-frecuente]").select("Universidad de los Andes");
  });

  it("caso exitoso: muestra solo las zonas dentro de la distancia elegida", () => {
    cy.get("[data-cy=lugar-frecuente]").select("Universidad Nacional de Colombia");
    cy.get("[data-cy=radio-km]").select("1");

    cy.get("[data-cy=item-zona-mapa]").should("have.length", 1).and("contain", "Teusaquillo");
    cy.get("[data-cy=distancia-zona]").should("contain", "0.8");
    cy.get("[data-cy=lugar-elegido]").should("contain", "Universidad Nacional de Colombia");
  });

  it("caso que falla: si ninguna zona cercana cumple los demás filtros, no muestra zonas", () => {
    cy.get("[data-cy=radio-km]").select("5");
    cy.get("[data-cy=filtro-seguridad]").select("80");

    cy.get("[data-cy=mapa-vacio]").should("be.visible");
  });
});

describe("HU23 — Explorar zonas en el mapa", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it("caso exitoso: muestra todas las zonas en el mapa y en la lista", () => {
    cy.visitar("/es/mapa");
    cy.contains("h1", "Explorar zonas en el mapa").should("be.visible");
    cy.get("[data-cy=total-mapa]").should("contain", "20 zonas en el mapa");
    cy.get("[data-cy=item-zona-mapa]").should("have.length", 20);
  });

  it("caso que falla: si no hay zonas registradas, lo indica", () => {
    // se guarda una lista de zonas vacía antes de cargar la página
    cy.visitar("/es/mapa", {
      onBeforeLoad(win) {
        win.localStorage.setItem("convive:zonas", "[]");
      },
    });
    cy.get("[data-cy=total-mapa]").should("contain", "Ninguna zona coincide");
    cy.get("[data-cy=mapa-vacio]").should("be.visible");
  });
});
