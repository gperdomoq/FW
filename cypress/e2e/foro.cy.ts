describe("HU39 — Crear publicación en el foro", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it("caso exitoso: publica un tema y lo muestra en el listado", () => {
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      cy.visitar("/es/foro/nuevo");

      cy.get("[data-cy=input-tema-titulo]").type("¿Cómo es vivir en Chapinero?");
      cy.get("[data-cy=input-tema-zona]").select("Chapinero");
      cy.get("[data-cy=input-tema-contenido]").type("Quiero saber si es seguro salir de noche por ahí.");
      cy.get("[data-cy=submit-tema]").click();

      cy.contains("¿Cómo es vivir en Chapinero?");
      cy.visitar("/es/foro");
      cy.contains("[data-cy=item-tema-foro]", "¿Cómo es vivir en Chapinero?");
    });
  });

  it("caso que falla: sin iniciar sesión no se puede publicar", () => {
    cy.visitar("/es/foro/nuevo");
    cy.contains("Inicia sesión para publicar un tema.");
    cy.get("[data-cy=input-tema-titulo]").should("not.exist");
  });
});

describe("HU40 — Comentar publicación del foro", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      cy.visitar("/es/foro/nuevo");
      cy.get("[data-cy=input-tema-titulo]").type("Tema de prueba para comentarios");
      cy.get("[data-cy=input-tema-contenido]").type("Contenido inicial del tema de prueba.");
      cy.get("[data-cy=submit-tema]").click();
      cy.url().should("match", /\/es\/foro\/\d+$/);
    });
  });

  it("caso exitoso: publica un comentario y aparece en la conversación", () => {
    cy.get("[data-cy=input-nuevo-comentario]").type("Yo viví ahí dos años y me encantó.");
    cy.get("[data-cy=submit-comentario]").click();

    cy.contains("[data-cy=item-comentario]", "Yo viví ahí dos años y me encantó.");
  });

  it("caso que falla: sin sesión iniciada no se puede comentar", () => {
    cy.url().then((urlDelTema) => {
      cy.cerrarSesion();
      cy.visitar(urlDelTema);

      cy.contains("Inicia sesión para comentar en este tema.");
      cy.get("[data-cy=input-nuevo-comentario]").should("not.exist");
    });
  });
});

describe("HU41 — Eliminar publicación propia del foro", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.fixture("usuario").then((usuario) => {
      cy.registrarUsuario(usuario);
      cy.visitar("/es/foro/nuevo");
      cy.get("[data-cy=input-tema-titulo]").type("Tema para eliminar");
      cy.get("[data-cy=input-tema-contenido]").type("Este tema se va a borrar en la prueba.");
      cy.get("[data-cy=submit-tema]").click();
    });
  });

  it("caso exitoso: elimina el tema tras confirmar", () => {
    cy.get("[data-cy=btn-eliminar-tema]").click();
    cy.get("[data-cy=btn-confirmar]").click();

    cy.url().should("include", "/es/foro");
    cy.contains("Tema para eliminar").should("not.exist");
  });

  it("caso que falla: cancelar la eliminación conserva el tema", () => {
    cy.get("[data-cy=btn-eliminar-tema]").click();
    cy.contains("button", "Cancelar").click();

    cy.contains("Tema para eliminar");
  });
});

function publicarTema(titulo: string, zona?: string) {
  cy.visitar("/es/foro/nuevo");
  cy.get("[data-cy=input-tema-titulo]").type(titulo);
  if (zona) cy.get("[data-cy=input-tema-zona]").select(zona);
  cy.get("[data-cy=input-tema-contenido]").type("Contenido de prueba con más de quince caracteres.");
  cy.get("[data-cy=submit-tema]").click();
  cy.url().should("match", /\/es\/foro\/\d+$/);
}

describe("HU42 — Consultar publicaciones del foro", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    // el foro arranca vacío: se publican dos por la UI
    cy.fixture("usuario").then((usuario) => cy.registrarUsuario(usuario));
    publicarTema("Tema sobre Chapinero", "Chapinero");
    publicarTema("Tema sobre La Candelaria", "La Candelaria");
    cy.visitar("/es/foro");
  });

  it("caso exitoso: filtrar por zona muestra solo los temas de esa zona", () => {
    cy.get("[data-cy=filtro-zona-foro]").select("Chapinero");

    cy.get("[data-cy=item-tema-foro]").should("have.length", 1);
    cy.contains("[data-cy=item-tema-foro]", "Tema sobre Chapinero");
  });

  it("caso que falla: un filtro de zona sin temas muestra el estado vacío", () => {
    cy.get("[data-cy=filtro-zona-foro]").select("Suba");

    cy.get("[data-cy=foro-vacio]").should("be.visible");
  });
});
