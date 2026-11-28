describe("HU02 — Iniciar sesión", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it("caso exitoso: inicia sesión con credenciales válidas", () => {
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      cy.cerrarSesion();

      cy.visitar("/es/login");
      cy.get("[data-cy=input-email]").type(usuario.email);
      cy.get("[data-cy=input-password]").type(usuario.password);
      cy.get("[data-cy=submit-login]").click();

      cy.url().should("include", "/es/zonas");
      cy.get("[data-cy=btn-avatar]").click();
      cy.get("[data-cy=user-name]").should("contain", usuario.name);
    });
  });

  it("caso que falla: muestra un error con credenciales incorrectas", () => {
    cy.visitar("/es/login");
    cy.get("[data-cy=input-email]").type("nadie@example.com");
    cy.get("[data-cy=input-password]").type("cualquierCosa123");
    cy.get("[data-cy=submit-login]").click();

    cy.get("[data-cy=error-login]").should("contain", "Correo o contraseña incorrectos");
    cy.url().should("include", "/es/login");
  });

  it("caso que falla: avisa cuando el back limita los intentos (429)", () => {
    // esta ruta se define después de la del back falso, así que gana ella
    cy.intercept("POST", "http://localhost:8080/auth/login", {
      statusCode: 429,
      body: { message: "Too Many Requests" },
      headers: { "access-control-allow-origin": "http://localhost:3000" },
    });

    cy.visitar("/es/login");
    cy.get("[data-cy=input-email]").type("ana@uniandes.edu.co");
    cy.get("[data-cy=input-password]").type("clave12345");
    cy.get("[data-cy=submit-login]").click();

    cy.get("[data-cy=error-login]").should(
      "contain",
      "Demasiados intentos. Espera un minuto e inténtalo de nuevo",
    );
    cy.url().should("include", "/es/login");
  });
});