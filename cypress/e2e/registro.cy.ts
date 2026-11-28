describe("HU01 — Registrar usuario", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visitar("/es/registro");
  });

  it("registra un usuario y lo manda al inicio", () => {
    cy.fixture("usuario").then((usuario) => {
      cy.get("[data-cy=input-name]").type(usuario.name);
      cy.get("[data-cy=input-email]").type(usuario.email);
      cy.get("[data-cy=input-password]").type(usuario.password);
      cy.get("[data-cy=submit-registro]").click();

      cy.url().should("eq", `${Cypress.config().baseUrl}/es`);
      cy.get("[data-cy=btn-avatar]").click();
      cy.get("[data-cy=user-name]").should("contain", usuario.name);
    });
  });

  it("no deja registrar con un correo inválido", () => {
    cy.get("[data-cy=input-name]").type("Ana");
    cy.get("[data-cy=input-email]").type("correo-malo");
    cy.get("[data-cy=input-password]").type("clave12345");
    cy.get("[data-cy=submit-registro]").click();

    cy.get("[data-cy=error-email]").should("contain", "Correo electrónico inválido");
    cy.url().should("include", "/es/registro");
  });
});