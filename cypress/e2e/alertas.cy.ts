function crearAlertaDesdeElFormulario(umbral: string, condicion: "mayorQue" | "menorQue" = "mayorQue") {
  cy.visitar("/es/alertas/nueva");
  cy.get("[data-cy=input-alerta-zona]").select("Chapinero");
  cy.get("[data-cy=input-alerta-indicador]").select("seguridad");
  cy.get("[data-cy=input-alerta-condicion]").select(condicion);
  cy.get("[data-cy=input-alerta-umbral]").type(umbral);
  cy.get("[data-cy=submit-alerta]").click();
}

describe("HU32 — Crear alerta", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => cy.registrarUsuario(usuario));
    cy.limpiarAlertasDeEjemplo();
  });

  it("caso exitoso: crea una alerta desde la zona y aparece en el listado", () => {
    cy.visitar("/es/zonas/1");
    cy.get("[data-cy=link-crear-alerta]").click();

    cy.get("[data-cy=input-alerta-indicador]").select("seguridad");
    cy.get("[data-cy=input-alerta-condicion]").select("mayorQue");
    cy.get("[data-cy=input-alerta-umbral]").type("50");
    cy.get("[data-cy=submit-alerta]").click();

    cy.url().should("include", "/es/alertas");
    cy.contains("[data-cy=item-alerta]", "Chapinero");
  });

  it("caso que falla: sin elegir zona no se puede guardar la alerta", () => {
    cy.visitar("/es/alertas/nueva");
    cy.get("[data-cy=input-alerta-umbral]").type("50");
    cy.get("[data-cy=submit-alerta]").click();

    cy.get("[data-cy=error-alerta-zona]").should("be.visible");
    cy.url().should("include", "/es/alertas/nueva");
  });
});

describe("HU33 — Editar alerta", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      cy.limpiarAlertasDeEjemplo();
      crearAlertaDesdeElFormulario("50");
    });
  });

  it("caso exitoso: edita el valor límite de la alerta", () => {
    cy.get("[data-cy=btn-editar-alerta]").click();
    cy.get("[data-cy=input-alerta-umbral]").clear();
    cy.get("[data-cy=input-alerta-umbral]").type("70");
    cy.get("[data-cy=submit-alerta]").click();

    cy.url().should("include", "/es/alertas");
    cy.contains("70");
  });

  it("caso que falla: dejar el umbral vacío al editar no guarda los cambios", () => {
    cy.get("[data-cy=btn-editar-alerta]").click();
    cy.get("[data-cy=input-alerta-umbral]").clear();
    cy.get("[data-cy=submit-alerta]").click();

    cy.get("[data-cy=error-alerta-umbral]").should("be.visible");
    cy.url().should("include", "/editar");
  });
});

describe("HU34 — Eliminar alerta", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      cy.limpiarAlertasDeEjemplo();
      crearAlertaDesdeElFormulario("50");
    });
  });

  it("caso exitoso: elimina la alerta tras confirmar", () => {
    cy.get("[data-cy=btn-eliminar-alerta]").click();
    cy.get("[data-cy=btn-confirmar]").click();

    cy.get("[data-cy=alertas-vacio]").should("be.visible");
  });

  it("caso que falla: cancelar la eliminación conserva la alerta", () => {
    cy.get("[data-cy=btn-eliminar-alerta]").click();
    cy.contains("button", "Cancelar").click();

    cy.get("[data-cy=item-alerta]").should("have.length", 1);
  });
});

describe("HU35 — Listar mis alertas", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      cy.limpiarAlertasDeEjemplo();
    });
  });

  it("caso exitoso: el listado muestra la alerta creada con su estado activa", () => {
    crearAlertaDesdeElFormulario("50");
    cy.visitar("/es/alertas");

    cy.get("[data-cy=item-alerta]").should("have.length", 1);
    cy.contains("Activa");
  });

  it("caso que falla: sin ninguna alerta creada se muestra el estado vacío", () => {
    cy.visitar("/es/alertas");

    cy.get("[data-cy=alertas-vacio]").should("be.visible");
    cy.get("[data-cy=item-alerta]").should("not.exist");
  });
});
