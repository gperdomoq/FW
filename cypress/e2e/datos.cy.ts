// R05 — Actualización/carga de información geográfica

describe("HU21 — Sincronizar ahora", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visitar("/es/datos");
  });

  it("caso exitoso: sincroniza y lo anota en el registro", () => {
    cy.get("[data-cy=btn-sincronizar]").click();
    cy.get("[data-cy=btn-confirmar]").click();

    // la simulación tarda unos segundos (6 fuentes)
    cy.get("[data-cy=estado-sync]", { timeout: 10000 }).should("contain", "Completado");
    cy.get("[data-cy=item-registro]").first().should("contain", "Sincronización").and("contain", "Completada");
  });

  it("caso que falla: cancelar en el diálogo no sincroniza nada", () => {
    cy.get("[data-cy=btn-sincronizar]").click();
    cy.contains("button", "Cancelar").click();

    cy.get("[data-cy=registro-vacio]").should("be.visible");
    cy.get("[data-cy=estado-sync]").should("not.contain", "Completado");
  });

  it("caso que falla: cancelar mientras está en curso deja la sincronización cancelada", () => {
    cy.get("[data-cy=btn-sincronizar]").click();
    cy.get("[data-cy=btn-confirmar]").click();
    cy.get("[data-cy=btn-cancelar-sync]").click();

    cy.get("[data-cy=estado-sync]").should("contain", "Cancelada");
    cy.get("[data-cy=item-registro]").first().should("contain", "Cancelada");
  });
});

describe("HU20 — Actualizar indicadores manualmente", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visitar("/es/datos");
    cy.get("[data-cy=link-editar-indicadores]").first().click();
    cy.url().should("include", "/es/datos/1");
  });

  it("caso exitoso: guarda un indicador y se ve en la tabla y en el registro", () => {
    cy.get("[data-cy=input-seguridad]").clear().type("80");
    cy.get("[data-cy=submit-indicadores]").click();

    cy.get("[data-cy=msg-indicadores-guardados]").should("contain", "Chapinero");
    cy.get("[data-cy=fila-indicadores]").first().should("contain", "80");
    cy.get("[data-cy=item-registro]").first().should("contain", "Manual").and("contain", "Chapinero");
  });

  it("caso que falla: no acepta un valor mayor que 100", () => {
    cy.get("[data-cy=input-seguridad]").clear().type("150");
    cy.get("[data-cy=submit-indicadores]").click();

    cy.get("[data-cy=error-seguridad]").should("contain", "entre 0 y 100");
    cy.url().should("include", "/es/datos/1");
  });
});

describe("HU21 — Programar la actualización automática", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visitar("/es/datos");
    cy.get("[data-cy=form-programacion]").should("have.attr", "data-listo", "true");
  });

  it("caso exitoso: guarda la programación y muestra la próxima ejecución", () => {
    cy.get("[data-cy=programacion-activa]").check();
    cy.get("[data-cy=programacion-frecuencia]").select("diaria");
    cy.get("[data-cy=programacion-hora]").type("04:30");
    cy.get("[data-cy=btn-guardar-programacion]").click();

    cy.get("[data-cy=proxima-ejecucion]").should("contain", "Programación guardada").and("contain", "Próxima ejecución");
    cy.reload();
    cy.get("[data-cy=form-programacion]").should("have.attr", "data-listo", "true");
    cy.get("[data-cy=programacion-activa]").should("be.checked");
  });

  it("caso que falla: si está desactivada no hay próxima ejecución", () => {
    cy.get("[data-cy=programacion-activa]").should("not.be.checked");
    cy.get("[data-cy=programacion-frecuencia]").should("be.disabled");
    cy.get("[data-cy=proxima-ejecucion]").should("contain", "desactivada");
  });
});

describe("HU22 — Consultar historial de actualizaciones", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visitar("/es/datos");
  });

  it("caso exitoso: una edición manual aparece en el registro", () => {
    cy.get("[data-cy=link-editar-indicadores]").eq(1).click();
    cy.get("[data-cy=input-ocio]").clear().type("90");
    cy.get("[data-cy=submit-indicadores]").click();

    cy.get("[data-cy=item-registro]").should("have.length", 1).first().should("contain", "Manual").and("contain", "La Candelaria");
  });

  it("caso que falla: sin actualizaciones el registro lo indica", () => {
    cy.get("[data-cy=registro-vacio]").should("contain", "Todavía no hay actualizaciones registradas");
    cy.get("[data-cy=item-registro]").should("not.exist");
  });
});
