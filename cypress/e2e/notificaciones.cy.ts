import { sembrarNotificacionFalsa } from "../support/api-stub-convive";

describe("HU36 — Recibir notificación en plataforma", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => cy.registrarUsuario(usuario));
  });

  it("caso exitoso: una notificación generada por el back aparece en la campana", () => {
    sembrarNotificacionFalsa();
    cy.visitar("/es/zonas");

    cy.get("[data-cy=badge-notificaciones]").should("be.visible");
    cy.get("[data-cy=btn-notificaciones]").click();
    cy.get("[data-cy=item-notificacion]").should("have.length", 1);
  });

  it("caso que falla: sin notificaciones la campana muestra el estado vacío", () => {
    cy.visitar("/es/zonas");
    cy.get("[data-cy=btn-notificaciones]").click();

    cy.get("[data-cy=notificaciones-vacio]").should("be.visible");
  });
});

describe("HU37 — Recibir notificación por correo", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => cy.registrarUsuario(usuario));
  });

  it("caso exitoso: el correo simulado por el back aparece en la página de notificaciones", () => {
    sembrarNotificacionFalsa({ canal: "correo" });
    cy.visitar("/es/notificaciones");

    cy.get("[data-cy=pref-notif-correo]").should("be.checked");
    cy.get("[data-cy=item-correo-simulado]").should("have.length", 1);
  });

  it("caso que falla: sin correos simulados se muestra el estado vacío", () => {
    cy.visitar("/es/notificaciones");

    cy.get("[data-cy=correos-vacio]").should("be.visible");
  });
});

describe("HU38 — Configurar preferencias de notificación", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => cy.registrarUsuario(usuario));
  });

  it("caso exitoso: la preferencia elegida se mantiene guardada tras recargar", () => {
    cy.visitar("/es/notificaciones");
    cy.get("[data-cy=pref-notif-plataforma]").uncheck();

    cy.reload();

    cy.get("[data-cy=pref-notif-plataforma]").should("not.be.checked");
  });

  it("caso que falla: con ambos canales apagados las preferencias quedan guardadas así", () => {
    cy.visitar("/es/notificaciones");
    cy.get("[data-cy=pref-notif-plataforma]").uncheck();
    cy.get("[data-cy=pref-notif-correo]").uncheck();

    cy.reload();

    cy.get("[data-cy=pref-notif-plataforma]").should("not.be.checked");
    cy.get("[data-cy=pref-notif-correo]").should("not.be.checked");
  });
});
