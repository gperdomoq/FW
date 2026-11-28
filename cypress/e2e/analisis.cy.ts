// R11 — Análisis personalizado de zonas

// guarda las preferencias con los valores indicados (1 a 5); el resto queda en 3
function guardarPreferencias(valores: Record<string, number>) {
  cy.visitar("/es/preferencias");
  for (const [criterio, valor] of Object.entries(valores)) {
    cy.get(`[data-cy=pref-${criterio}-${valor}]`).click();
  }
  cy.contains("button", "Guardar preferencias").click();
  cy.get("[data-cy=mensaje-preferencias]").should("be.visible");
}

describe("HU58 — Ver ranking de zonas según conveniencia", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it("caso exitoso: ordena las zonas según las preferencias", () => {
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      guardarPreferencias({
        precio: 5,
        transporte: 1,
        seguridad: 1,
        calidadAire: 1,
        restaurantesOcio: 1,
        serviciosEsenciales: 1,
      });

      cy.visitar("/es/analisis");
      cy.get("[data-cy=btn-calcular-analisis]").click();

      cy.get("[data-cy=item-ranking]").should("have.length", 20);
      cy.get("[data-cy=item-ranking]").first().should("contain", "Kennedy").and("contain", "78/100");
    });
  });

  it("caso que falla: sin sesión iniciada pide iniciar sesión", () => {
    cy.visitar("/es/analisis");

    cy.get("[data-cy=aviso-login]").should("contain", "Inicia sesión");
    cy.get("[data-cy=btn-calcular-analisis]").should("not.exist");
  });
});

describe("HU26 — Generar análisis de conveniencia", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
    });
  });

  it("caso exitoso: calcula el puntaje de la zona con su desglose", () => {
    guardarPreferencias({}); // todas en 3
    cy.visitar("/es/zonas/1");
    cy.get("[data-cy=btn-calcular-analisis]").click();

    cy.get("[data-cy=puntaje-total]").should("contain", "72/100");
    cy.get("[data-cy=resultado-analisis]").should("contain", "Conveniente para ti").and("contain", "Transporte");
  });

  it("caso que falla: si no se pueden cargar las preferencias pide configurarlas", () => {
    cy.intercept("GET", "http://localhost:8080/preferencias/me", {
      statusCode: 500,
      body: { message: "Error" },
      headers: { "access-control-allow-origin": "http://localhost:3000" },
    });
    cy.visitar("/es/zonas/1");

    cy.get("[data-cy=aviso-preferencias]").should("contain", "configura tus preferencias");
    cy.get("[data-cy=btn-calcular-analisis]").should("not.exist");
  });
});

describe("HU27 — Ver desglose del índice de conveniencia", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it("caso exitoso: muestra el puntaje e importancia de cada categoría", () => {
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      guardarPreferencias({ transporte: 5 });
      cy.visitar("/es/zonas/1");
      cy.get("[data-cy=btn-calcular-analisis]").click();

      cy.get("[data-cy=resultado-analisis]")
        .should("contain", "Transporte (importancia 5 de 5)")
        .and("contain", "95/100")
        .and("contain", "Calidad del aire");
    });
  });

  it("caso que falla: sin sesión no se muestra ningún desglose", () => {
    cy.visitar("/es/zonas/1");
    cy.get("[data-cy=aviso-login]").should("be.visible");
    cy.get("[data-cy=resultado-analisis]").should("not.exist");
  });
});

describe("HU28 — Consultar análisis previos", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
    });
  });

  it("caso exitoso: guarda el análisis y muestra el cambio al recalcular", () => {
    guardarPreferencias({}); // todas en 3 → Chapinero 72
    cy.visitar("/es/zonas/1");
    cy.get("[data-cy=btn-calcular-analisis]").click();
    cy.get("[data-cy=puntaje-total]").should("contain", "72/100");

    guardarPreferencias({ restaurantesOcio: 5, transporte: 5 }); // Chapinero sube
    cy.visitar("/es/zonas/1");
    cy.get("[data-cy=btn-calcular-analisis]").click();
    cy.get("[data-cy=cambio-analisis]").should("contain", "Antes 72");

    cy.visitar("/es/analisis");
    cy.get("[data-cy=item-previo]").should("have.length", 2);
  });

  it("caso que falla: sin análisis guardados la lista está vacía", () => {
    guardarPreferencias({});
    cy.visitar("/es/analisis");
    cy.get("[data-cy=previos-vacio]").should("contain", "Todavía no tienes análisis guardados");
  });
});