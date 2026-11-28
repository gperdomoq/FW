import { iniciarVivienda, publicarVivienda, tarjetaPropia, sembrarPropio, visitarSinSesion, recargarVivienda } from "../support/vivienda";
beforeEach(iniciarVivienda);

describe("HU43 — Buscar apartamentos con filtros",()=>{
  it("caso exitoso: combina dirección, precio, habitaciones y área",()=>{
    cy.get("[data-cy=filter-texto]").type("Calle 53");cy.get("[data-cy=filter-precio]").type("1600000");cy.get("[data-cy=filter-habitaciones]").type("2");cy.get("[data-cy=filter-area]").type("60");
    cy.get("[data-cy=apartment-card]").should("have.length",1).and("contain","Teusaquillo");
  });
  it("caso que falla: búsqueda sin coincidencias muestra vacío",()=>{
    cy.get("[data-cy=filter-texto]").type("dirección inexistente");cy.get("[data-cy=apartment-card]").should("not.exist");cy.contains("No hay apartamentos para esta búsqueda").should("be.visible");
  });
});
describe("HU44 — Ordenar resultados",()=>{
  it("caso exitoso: ordena por precio y por cercanía",()=>{
    cy.get("[data-cy=sort-apartments]").select("precioDesc");cy.get("[data-cy=apartment-card]").first().should("contain","Usaquén");
    cy.get("[data-cy=sort-apartments]").select("cercania");cy.get("[data-cy=sort-reference]").select("3");cy.get("[data-cy=apartment-card]").first().should("contain","Teusaquillo");
  });
  it("caso que falla: cercanía requiere elegir una referencia",()=>{
    cy.get("[data-cy=sort-apartments]").select("cercania");cy.contains("Selecciona una zona para ordenar por cercanía").should("be.visible");cy.get("[data-cy=apartment-card]").first().should("contain","Sumapaz");
  });
});
describe("HU45 — Ver detalle de apartamento",()=>{
  it("caso exitoso: abre el detalle y su mapa conservando el inglés",()=>{
    cy.visitar("/en/apartamentos");
    for (let id = 4; id <= 20; id++) {
      cy.get(`[data-id="demo-${id}"]`).should("contain", "Apartment in").and("contain", "Fictional listing");
    }
    cy.get('[data-id="demo-1"] [data-cy=apartment-detail]').click();
    cy.location("pathname",{timeout:20000}).should("eq","/en/apartamentos/demo-1");
    cy.get("[data-cy=location-map]",{timeout:20000}).should("have.length",1).and("have.class","leaflet-container");
    cy.get("[data-cy=location-map] .leaflet-control-zoom-in").click();cy.contains("h1","Apartment in Chapinero").should("be.visible");
    cy.get('a[href="/en/zonas/1#opiniones-zona"]').should("exist");
  });
  it("caso que falla: ID inexistente muestra no encontrado",()=>{
    cy.visitar("/es/apartamentos/no-existe");cy.contains("Apartamento no encontrado").should("be.visible");cy.get("[data-cy=location-map]").should("not.exist");
  });
});
describe("HU46 — Publicar apartamento",()=>{
  it("caso exitoso: publica con foto y persiste al recargar",()=>{
    publicarVivienda();tarjetaPropia().find("[data-cy=apartment-photo]").should("have.attr","src","https://example.com/galerias.jpg");
    recargarVivienda();tarjetaPropia().should("exist");
  });
  it("caso que falla: campos vacíos y URL inválida impiden publicar",()=>{
    cy.get("[data-cy=input-imagen]").type("no-es-url");cy.get("[data-cy=submit-apartment]").click();
    cy.get("[data-cy=error-nombre]").should("be.visible");cy.get("[data-cy=error-imagen]").should("be.visible");cy.get("[data-cy=apartment-card]").should("have.length",20);
  });
});
describe("HU47 — Editar apartamento",()=>{
  it("caso exitoso: guarda el nuevo precio y lo conserva al recargar",()=>{
    sembrarPropio();tarjetaPropia().find("[data-cy=edit-apartment]").click();cy.get("[data-cy=input-precio]").clear().type("1350000");cy.get("[data-cy=submit-apartment]").click();
    recargarVivienda();tarjetaPropia().should("contain","1.350.000");
  });
  it("caso que falla: precio negativo no reemplaza la publicación",()=>{
    sembrarPropio();tarjetaPropia().find("[data-cy=edit-apartment]").click();cy.get("[data-cy=input-precio]").clear().type("-1");cy.get("[data-cy=submit-apartment]").click();cy.get("[data-cy=error-precio]").should("be.visible");tarjetaPropia().should("contain","1.450.000");
  });
});
describe("HU48 — Eliminar apartamento",()=>{
  it("caso exitoso: confirmar elimina y persiste",()=>{
    sembrarPropio();tarjetaPropia().find("[data-cy=delete-apartment]").click();cy.get("[data-cy=btn-confirmar]").click();tarjetaPropia().should("not.exist");recargarVivienda();tarjetaPropia().should("not.exist");
  });
  it("caso que falla: cancelar impide la eliminación",()=>{
    sembrarPropio();tarjetaPropia().find("[data-cy=delete-apartment]").click();cy.get('[role="dialog"]').should("be.visible");cy.get("body").type("{esc}");cy.get('[role="dialog"]').should("not.exist");tarjetaPropia().should("exist");
  });
});
describe("HU49 — Listar mis apartamentos",()=>{
  it("caso exitoso: muestra únicamente publicaciones propias",()=>{
    publicarVivienda();cy.get("[data-cy=my-apartments]").click();cy.get("[data-cy=apartment-card]").should("have.length",1);tarjetaPropia().should("exist");cy.get("[data-cy=all-apartments]").click();cy.get("[data-cy=apartment-card]").should("have.length",21);
  });
  it("caso que falla: visitante debe iniciar sesión",()=>{
    visitarSinSesion("/es/apartamentos");cy.get("[data-cy=my-apartments]").click();cy.get("[data-cy=my-apartments-login]").should("be.visible");cy.get("[data-cy=apartment-card]").should("not.exist");
  });
});
