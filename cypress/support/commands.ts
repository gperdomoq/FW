/// <reference types="cypress" />

type Usuario = { name: string; email: string; password: string };

Cypress.Commands.add("registrarUsuario", (usuario: Usuario) => {
  cy.visitar("/es/registro");
  cy.get("[data-cy=input-name]").type(usuario.name);
  cy.get("[data-cy=input-email]").type(usuario.email);
  cy.get("[data-cy=input-password]").type(usuario.password);
  cy.get("[data-cy=submit-registro]").click();
  cy.url().should("eq", `${Cypress.config().baseUrl}/es`);
});

Cypress.Commands.add("cerrarSesion", () => {
  cy.get("[data-cy=btn-avatar]").click();
  cy.get("[data-cy=btn-logout]").click();
});

Cypress.Commands.add("limpiarAlertasDeEjemplo", () => {
  cy.window().then((win) => {
    Object.keys(win.localStorage)
      .filter(
        (k) =>
          k.startsWith("convive:alertas:") ||
          k.startsWith("convive:notificaciones:"),
      )
      .forEach((k) => win.localStorage.removeItem(k));
  });
});


Cypress.Commands.add("visitar", (url: string, options?: Partial<Cypress.VisitOptions>) => {
  cy.visit(url, options);
  cy.get('html[data-hidratado="true"]', { timeout: 15000 });
});

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      registrarUsuario(usuario: Usuario): Chainable<void>;
      cerrarSesion(): Chainable<void>;
      visitar(url: string, options?: Partial<VisitOptions>): Chainable<void>;
      limpiarAlertasDeEjemplo(): Chainable<void>;
    }
  }
}

export {};