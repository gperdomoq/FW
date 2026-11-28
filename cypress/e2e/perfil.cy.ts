describe("HU03 — Editar perfil", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      cy.visitar("/es/perfil");
    });
  });

  it("caso exitoso: edita el nombre y la universidad, muestra confirmación", () => {
    cy.get("[data-cy=input-name]").clear().type("Ana Pérez Gómez");
    cy.get("[data-cy=input-university]").type("Universidad de los Andes");
    cy.get("[data-cy=submit-perfil]").click();
    cy.get("[data-cy=mensaje-perfil]").should("contain", "Tus datos fueron actualizados");
  });

  it("caso que falla: no permite cambiar a un correo ya usado por otra cuenta", () => {
    cy.cerrarSesion();
    cy.registrarUsuario({
      name: "Otro Usuario",
      email: "otro-perfil@example.com",
      password: "otraClave123",
    });
    cy.visitar("/es/perfil");

    cy.get("[data-cy=input-email]").clear().type("ana@uniandes.edu.co");
    cy.get("[data-cy=submit-perfil]").click();
    cy.get("[data-cy=error-email]").should("contain", "Ya existe una cuenta con este correo");
  });

  it("caso que falla: cambiar la contraseña sin la actual muestra error", () => {
    cy.get("[data-cy=input-newPassword]").type("nuevaClave123");
    cy.get("[data-cy=submit-perfil]").click();
    cy.get("[data-cy=error-currentPassword]").should(
      "contain",
      "Escribe tu contraseña actual para cambiarla",
    );
  });

  it("caso exitoso: cambia la contraseña con la actual correcta", () => {
    cy.fixture("usuario").then((usuario) => {
      cy.get("[data-cy=input-newPassword]").type("nuevaClave123");
      cy.get("[data-cy=input-currentPassword]").type(usuario.password);
      cy.get("[data-cy=submit-perfil]").click();
      cy.get("[data-cy=mensaje-perfil]").should("contain", "Tus datos fueron actualizados");
    });
  });
});

describe("HU04 — Eliminar cuenta", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      cy.visitar("/es/perfil");
    });
  });

  it("caso exitoso: elimina la cuenta con la contraseña correcta", () => {
    cy.fixture("usuario").then((usuario) => {
      cy.get("[data-cy=btn-abrir-eliminar-cuenta]").click();
      cy.get("[data-cy=input-delete-password]").type(usuario.password);
      cy.get("[data-cy=btn-confirmar]").click();

      cy.url().should("eq", `${Cypress.config().baseUrl}/es`);
      cy.contains("Registrarme");
    });
  });

  it("caso que falla: no elimina la cuenta con la contraseña incorrecta", () => {
    cy.get("[data-cy=btn-abrir-eliminar-cuenta]").click();
    cy.get("[data-cy=input-delete-password]").type("claveIncorrecta");
    cy.get("[data-cy=btn-confirmar]").click();

    cy.get("[data-cy=error-delete-password]").should("contain", "La contraseña no es correcta");
    cy.visitar("/es/perfil");
    cy.contains("Mi perfil");
  });
});