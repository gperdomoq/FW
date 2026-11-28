function enviarConsultaAlAsistente(texto: string) {
  cy.visitar("/es/asistente");
  cy.get("[data-cy=input-asistente]").type(texto);
  cy.get("[data-cy=btn-enviar-mensaje]").click();
 
  cy.get("[data-cy=asistente-cargando]").should("exist");
  cy.get("[data-cy=asistente-cargando]").should("not.exist");
}

describe("HU09 — Consultar historial", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it("caso exitoso: muestra las entradas generadas por el usuario", () => {
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      enviarConsultaAlAsistente("busco algo tranquilo cerca de la universidad");

      cy.visitar("/es/historial");
      cy.contains("[data-cy=item-historial]", "busco algo tranquilo cerca de la universidad");
    });
  });

  it("caso que falla: el historial de un usuario no muestra actividad de otro", () => {
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      enviarConsultaAlAsistente("busco algo tranquilo y economico");
      cy.cerrarSesion();

      cy.registrarUsuario({
        name: "Otro Usuario",
        email: "otro-historial@example.com",
        password: "otraClave123",
      });
      cy.visitar("/es/historial");

      cy.get("[data-cy=historial-vacio]").should("be.visible");
      cy.get("[data-cy=item-historial]").should("not.exist");
    });
  });
});

describe("HU10 — Filtrar historial", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      enviarConsultaAlAsistente("busco algo tranquilo cerca de la universidad");
      cy.visitar("/es/historial");
    });
  });

  it("caso exitoso: filtra por tipo y muestra solo las entradas correspondientes", () => {
    cy.get("[data-cy=filtro-asistente]").click();
    cy.get("[data-cy=item-historial]").should("have.length", 1);
  });

  it("caso que falla: un filtro sin resultados muestra el mensaje de vacío", () => {
    cy.get("[data-cy=filtro-apartamento]").click();
    cy.get("[data-cy=historial-filtro-vacio]").should("be.visible");
  });
});

describe("HU11 — Eliminar entrada del historial", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      enviarConsultaAlAsistente("busco algo tranquilo y economico");
      enviarConsultaAlAsistente("busco algo cerca del transporte publico");
      cy.visitar("/es/historial");
    });
  });

  it("caso exitoso: elimina una entrada y desaparece de la lista", () => {
    cy.get("[data-cy=item-historial]").should("have.length", 2);
    cy.get("[data-cy=item-historial]").first().find("[data-cy=btn-eliminar-entrada]").click();
    cy.get("[data-cy=item-historial]").should("have.length", 1);
  });

  it("caso que falla: eliminar una entrada no borra las demás", () => {
    cy.get("[data-cy=item-historial]").first().find("[data-cy=btn-eliminar-entrada]").click();
    cy.contains("[data-cy=item-historial]", "economico");
  });
});

describe("HU12 — Vaciar historial", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      enviarConsultaAlAsistente("busco algo cerca del transporte publico");
      cy.visitar("/es/historial");
    });
  });

  it("caso exitoso: vacía todo el historial tras confirmar", () => {
    cy.get("[data-cy=btn-vaciar-historial]").click();
    cy.get("[data-cy=btn-confirmar]").click();
    cy.get("[data-cy=historial-vacio]").should("be.visible");
  });

  it("caso que falla: cancelar el vaciado conserva las entradas", () => {
    cy.get("[data-cy=btn-vaciar-historial]").click();
    cy.contains("button", "Cancelar").click();

    cy.get("[data-cy=item-historial]").should("have.length", 1);
    cy.get("[data-cy=historial-vacio]").should("not.exist");
  });
});