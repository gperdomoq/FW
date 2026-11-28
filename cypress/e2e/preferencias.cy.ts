describe("HU05-HU08 — Preferencias", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      cy.visitar("/es/preferencias"); // el registro ahora manda a inicio, no aquí
    });
  });

  it("caso exitoso: configura y guarda las preferencias (HU05)", () => {
    cy.get("[data-cy=pref-transporte-5]").click();
    cy.contains("button", "Guardar preferencias").click();
    cy.get("[data-cy=mensaje-preferencias]").should("contain", "Preferencias guardadas");
  });

  it("caso que falla: sin sesión iniciada, pide iniciar sesión", () => {
    cy.clearLocalStorage();
    cy.visitar("/es/preferencias");
    cy.contains("Iniciar sesión");
  });

  it("caso exitoso: edita un valor y el cambio persiste (HU06/HU07)", () => {
    cy.get("[data-cy=pref-precio-1]").click();
    cy.contains("button", "Guardar preferencias").click();
    cy.get("[data-cy=mensaje-preferencias]").should("contain", "Preferencias guardadas");

    cy.reload();
    cy.get("[data-cy=pref-precio-1]").should("have.attr", "aria-pressed", "true");
  });

  it("caso que falla: restablecer sin confirmar conserva los valores personalizados (HU08)", () => {
    cy.get("[data-cy=pref-seguridad-5]").click();
    cy.contains("button", "Guardar preferencias").click();
    cy.get("[data-cy=mensaje-preferencias]").should("contain", "Preferencias guardadas");

    cy.contains("button", "Restablecer valores").click();
    cy.contains("button", "Cancelar").click();

    cy.get("[data-cy=pref-seguridad-5]").should("have.attr", "aria-pressed", "true");
  });

  it("caso exitoso: restablece los valores por defecto tras confirmar (HU08)", () => {
    cy.get("[data-cy=pref-seguridad-5]").click();
    cy.contains("button", "Guardar preferencias").click();

    cy.contains("button", "Restablecer valores").click();
    cy.get("[data-cy=btn-confirmar]").click();

    cy.get("[data-cy=mensaje-preferencias]").should("contain", "restablecidas");
    cy.get("[data-cy=pref-seguridad-3]").should("have.attr", "aria-pressed", "true");
  });
});