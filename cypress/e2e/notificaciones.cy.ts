function crearAlertaQueYaSeCumple() {
  cy.visitar("/es/alertas/nueva");
  cy.get("[data-cy=input-alerta-zona]").select("Chapinero");
  cy.get("[data-cy=input-alerta-indicador]").select("seguridad");
  cy.get("[data-cy=input-alerta-condicion]").select("mayorQue");
  // Chapinero ya tiene seguridad --> 60
  cy.get("[data-cy=input-alerta-umbral]").type("50");
  cy.get("[data-cy=submit-alerta]").click();
}

describe("HU36 — Recibir notificación en plataforma", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => cy.registrarUsuario(usuario));
    cy.limpiarAlertasDeEjemplo();
  });

  it("caso exitoso: al navegar por la app se genera la notificación sola", () => {
    crearAlertaQueYaSeCumple();

    // useRevisarAlertas() vive en el Header, así que basta con visitar cualquier página
    cy.visitar("/es/zonas");
    cy.get("[data-cy=btn-notificaciones]").click();
    cy.get("[data-cy=item-notificacion]").should("have.length", 1);
  });

  it("caso que falla: una alerta que no se cumple no genera notificaciones", () => {
    cy.visitar("/es/alertas/nueva");
    cy.get("[data-cy=input-alerta-zona]").select("Chapinero");
    cy.get("[data-cy=input-alerta-indicador]").select("seguridad");
    cy.get("[data-cy=input-alerta-condicion]").select("mayorQue");
    cy.get("[data-cy=input-alerta-umbral]").type("90");
    cy.get("[data-cy=submit-alerta]").click();

    cy.visitar("/es/zonas");
    cy.get("[data-cy=btn-notificaciones]").click();
    cy.get("[data-cy=notificaciones-vacio]").should("be.visible");
  });
});

describe("HU37 — Recibir notificación por correo", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => cy.registrarUsuario(usuario));
    cy.limpiarAlertasDeEjemplo();
  });

  it("caso exitoso: con el correo activado, cumplir la alerta simula un envío", () => {
    cy.visitar("/es/notificaciones");
    cy.get("[data-cy=pref-notif-correo]").should("be.checked");

    crearAlertaQueYaSeCumple();
    cy.visitar("/es/notificaciones");

    cy.get("[data-cy=item-correo-simulado]").should("have.length", 1);
  });

  it("caso que falla: con el correo desactivado no se simula ningún envío", () => {
    cy.visitar("/es/notificaciones");
    cy.get("[data-cy=pref-notif-correo]").uncheck();

    crearAlertaQueYaSeCumple();
    cy.visitar("/es/notificaciones");

    cy.get("[data-cy=correos-vacio]").should("be.visible");
  });
});

describe("HU38 — Configurar preferencias de notificación", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => cy.registrarUsuario(usuario));
    cy.limpiarAlertasDeEjemplo();
  });

  it("caso exitoso: la preferencia elegida se mantiene guardada tras recargar", () => {
    cy.visitar("/es/notificaciones");
    cy.get("[data-cy=pref-notif-plataforma]").uncheck();

    cy.reload();

    cy.get("[data-cy=pref-notif-plataforma]").should("not.be.checked");
  });

  it("caso que falla: con ambos canales apagados, la alerta cumplida no avisa por ningún medio", () => {
    cy.visitar("/es/notificaciones");
    cy.get("[data-cy=pref-notif-plataforma]").uncheck();
    cy.get("[data-cy=pref-notif-correo]").uncheck();

    crearAlertaQueYaSeCumple();
    cy.visitar("/es/notificaciones");

    cy.get("[data-cy=notificaciones-vacio]").should("be.visible");
    cy.get("[data-cy=correos-vacio]").should("be.visible");
  });
});
