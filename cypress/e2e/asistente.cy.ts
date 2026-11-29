describe("HU13 — Consultar zona mediante lenguaje natural", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      cy.visitar("/es/asistente");
    });
  });

  it("caso exitoso: una consulta específica devuelve recomendaciones", () => {
    cy.get("[data-cy=input-asistente]").type("busco algo tranquilo cerca de la universidad");
    cy.get("[data-cy=btn-enviar-mensaje]").click();

    cy.get("[data-cy=asistente-cargando]").should("be.visible");
    cy.contains("coincidencia", { timeout: 5000 });
  });

  it("caso que falla: una consulta demasiado corta pide aclaración en vez de resultados", () => {
    cy.get("[data-cy=input-asistente]").type("zona linda");
    cy.get("[data-cy=btn-enviar-mensaje]").click();

    cy.contains("Cuéntame un poco más", { timeout: 5000 });
    cy.contains("coincidencia").should("not.exist");
  });
});

describe("HU14 — Refinar resultados con el asistente", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      cy.visitar("/es/asistente");
    });
  });

  it("caso exitoso: un segundo mensaje refina la conversación activa", () => {
    cy.get("[data-cy=input-asistente]").type("busco algo tranquilo y economico");
    cy.get("[data-cy=btn-enviar-mensaje]").click();
    cy.contains("coincidencia", { timeout: 5000 });

    cy.get("[data-cy=input-asistente]").type("mejor algo mas cerca del transporte");
    cy.get("[data-cy=btn-enviar-mensaje]").click();
    cy.contains("mejor algo mas cerca del transporte");
  });

  it("caso que falla: no se puede enviar un mensaje vacío", () => {
    cy.get("[data-cy=btn-enviar-mensaje]").should("be.disabled");
    cy.get("[data-cy=input-asistente]").type("   ");
    cy.get("[data-cy=btn-enviar-mensaje]").should("be.disabled");
  });
});

describe("HU15 — Consultar historial de conversaciones con el asistente", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      cy.visitar("/es/asistente");
    });
  });

  it("caso exitoso: las conversaciones anteriores aparecen en la barra lateral", () => {
    cy.get("[data-cy=input-asistente]").type("busco algo tranquilo y economico");
    cy.get("[data-cy=btn-enviar-mensaje]").click();
    cy.contains("coincidencia", { timeout: 5000 });

    cy.get("[data-cy=btn-nueva-conversacion]").click();
    cy.get("[data-cy=item-conversacion]").should("have.length", 2);
  });


  it("caso exitoso: las conversaciones se conservan al recargar la página", () => {
    cy.get("[data-cy=input-asistente]").type("busco algo tranquilo y economico");
    cy.get("[data-cy=btn-enviar-mensaje]").click();
    cy.contains("coincidencia", { timeout: 5000 });

    cy.reload();

    cy.get("[data-cy=item-conversacion]").should("have.length", 1);
    cy.contains("coincidencia", { timeout: 5000 });
  });


  it("caso que falla: sin conversaciones previas se muestra el mensaje de vacío", () => {
    cy.get("[data-cy=asistente-sin-conversaciones]").should("be.visible");
    cy.get("[data-cy=item-conversacion]").should("not.exist");
  });
});