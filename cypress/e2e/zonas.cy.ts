// R04 — Gestión de localidades/zonas

// espera a que React controle el formulario antes de escribir
function esperarFormulario() {
  cy.get("[data-cy=form-zona]").should("have.attr", "data-listo", "true");
}

function llenarFormularioZona(zona: {
  nombre: string;
  localidad: string;
  precioPromedio: string;
  estrato: string;
  descripcion: string;
}) {
  esperarFormulario();
  cy.get("[data-cy=input-nombre]").type(zona.nombre);
  cy.get("[data-cy=input-localidad]").select(zona.localidad);
  cy.get("[data-cy=input-precioPromedio]").type(zona.precioPromedio);
  cy.get("[data-cy=input-estrato]").select(zona.estrato);
  cy.get("[data-cy=input-descripcion]").type(zona.descripcion);
}

describe("HU17 — Crear zona", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visitar("/es/zonas/nueva");
  });

  it("caso exitoso: crea una zona y aparece en la lista", () => {
    cy.fixture("zona").then((zona) => {
      llenarFormularioZona(zona);
      cy.get("[data-cy=submit-zona]").click();

      cy.url().should("include", "/es/zonas?creada=");
      cy.get("[data-cy=total-zonas]").should("contain", "21 zonas encontradas");
      cy.contains("a", zona.nombre).should("be.visible");
    });
  });

  it("caso que falla: no deja crear una zona con un nombre que ya existe", () => {
    cy.fixture("zona").then((zona) => {
      llenarFormularioZona({ ...zona, nombre: "Chapinero" });
      cy.get("[data-cy=submit-zona]").click();

      cy.get("[data-cy=error-submit-zona]").should("contain", "Ya existe una zona con ese nombre");
      cy.url().should("include", "/es/zonas/nueva");
    });
  });

  it("caso que falla: no deja crear una zona sin elegir localidad", () => {
    cy.fixture("zona").then((zona) => {
      esperarFormulario();
      cy.get("[data-cy=input-nombre]").type(zona.nombre);
      cy.get("[data-cy=input-precioPromedio]").type(zona.precioPromedio);
      cy.get("[data-cy=input-descripcion]").type(zona.descripcion);
      cy.get("[data-cy=submit-zona]").click();

      cy.get("[data-cy=error-localidad]").should("contain", "Selecciona una de las localidades");
      cy.url().should("include", "/es/zonas/nueva");
    });
  });
});

describe("HU16 — Listar zonas", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it("caso exitoso: lista las zonas y abre el detalle de una", () => {
    cy.visitar("/es/zonas");
    cy.get("[data-cy=total-zonas]").should("contain", "20 zonas encontradas");

    cy.visitar("/es/zonas/1");
    cy.contains("h1", "Chapinero").should("be.visible");
  });

  it("caso que falla: una zona que no existe muestra el mensaje de error", () => {
    cy.visitar("/es/zonas/999");
    cy.contains("Esta zona no existe.").should("be.visible");
  });
});

describe("HU18 — Editar zona", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visitar("/es/zonas/1");
    cy.get("[data-cy=link-editar-zona]").click();
    // la primera vez Next compila la página de editar: puede tardar más de 4 s
    cy.url({ timeout: 15000 }).should("include", "/es/zonas/1/editar");
    esperarFormulario();
  });

  it("caso exitoso: guarda los cambios de la zona", () => {
    cy.get("[data-cy=input-precioPromedio]").clear().type("1900000");
    cy.get("[data-cy=submit-zona]").click();

    cy.get("[data-cy=msg-zona-editada]").should("contain", "Chapinero");
  });

  it("caso que falla: no deja guardar la zona sin nombre", () => {
    cy.get("[data-cy=input-nombre]").clear();
    cy.get("[data-cy=submit-zona]").click();

    cy.get("[data-cy=error-nombre]").should("contain", "Este campo es obligatorio");
    cy.url().should("include", "/editar");
  });
});

describe("HU19 — Eliminar zona", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visitar("/es/zonas/5");
    cy.contains("h1", "Suba").should("be.visible");
  });

  it("caso exitoso: elimina la zona tras confirmar", () => {
    cy.get("[data-cy=btn-eliminar-zona]").click();
    cy.get("[data-cy=btn-confirmar]").click();

    cy.get("[data-cy=msg-zona-eliminada]").should("contain", "Suba");
    cy.get("[data-cy=total-zonas]").should("contain", "19 zonas encontradas");
  });

  it("caso que falla: cancelar la eliminación conserva la zona", () => {
    cy.get("[data-cy=btn-eliminar-zona]").click();
    cy.contains("button", "Cancelar").click();

    cy.contains("h1", "Suba").should("be.visible");
    cy.visitar("/es/zonas");
    cy.get("[data-cy=total-zonas]").should("contain", "20 zonas encontradas");
  });
});
